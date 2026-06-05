import numpy as np
import json
import os
from collections import defaultdict
from typing import Dict, List, Tuple, Optional

class QLearningAgent:
    def __init__(self, learning_rate=0.1, discount_factor=0.95, epsilon=0.1, epsilon_decay=0.995, min_epsilon=0.01):
        """
        Initialize Q-learning agent for topic recommendations
        
        Parameters:
        - learning_rate (α): How much new information overrides old information (0-1)
        - discount_factor (γ): Importance of future rewards (0-1)
        - epsilon: Exploration rate - probability of choosing random action (0-1)
        - epsilon_decay: Rate at which epsilon decreases over time
        - min_epsilon: Minimum exploration rate
        """
        self.learning_rate = learning_rate
        self.discount_factor = discount_factor
        self.epsilon = epsilon
        self.epsilon_decay = epsilon_decay
        self.min_epsilon = min_epsilon
        
        # Q-table: state -> action -> Q-value
        # State is discretized topic performance vector (tuple)
        # Action is topic ID (string)
        self.q_table = defaultdict(lambda: defaultdict(float))
        
        # State encoder configuration
        self.state_bins = 5  # Discretize each topic score into 5 bins: [0, 0.2, 0.4, 0.6, 0.8, 1.0]
        self.bin_size = 1.0 / self.state_bins
        
        # Statistics
        self.training_episodes = 0
        self.total_rewards = []
        
        # Load Q-table if exists
        self.load_q_table()
    
    def discretize_score(self, score: float) -> int:
        """
        Discretize a continuous score (0-1) into bins
        
        Args:
            score: Continuous score between 0 and 1
            
        Returns:
            Bin index (0 to state_bins-1)
        """
        if score < 0:
            return 0
        if score >= 1.0:
            return self.state_bins - 1
        
        # Map score to bin: [0, 0.2) -> 0, [0.2, 0.4) -> 1, etc.
        bin_index = int(score / self.bin_size)
        return min(bin_index, self.state_bins - 1)
    
    def encode_state(self, state_vector: Dict[str, float], course_id: str) -> Tuple:
        """
        Encode state vector into discrete state representation
        
        Args:
            state_vector: Dictionary mapping topicId -> performance score (0-1)
            course_id: Course identifier for state uniqueness
            
        Returns:
            Discrete state representation (tuple)
        """
        # Sort topic IDs for consistent ordering
        sorted_topics = sorted(state_vector.keys())
        
        # Discretize each topic score
        discretized = tuple(
            self.discretize_score(state_vector.get(topic_id, 0.0))
            for topic_id in sorted_topics
        )
        
        # Create state key: (course_id, discretized_scores_tuple)
        state_key = (course_id, discretized)
        
        return state_key
    
    def mask_actions(self, valid_topic_ids: List[str], completed_topics: set) -> List[str]:
        """
        Apply action masking to filter valid topics
        
        Args:
            valid_topic_ids: List of topic IDs that satisfy dependencies
            completed_topics: Set of completed topic IDs to exclude
            
        Returns:
            List of valid, non-completed topic IDs
        """
        # Filter out completed topics
        valid_actions = [
            topic_id for topic_id in valid_topic_ids
            if topic_id not in completed_topics
        ]
        
        return valid_actions
    
    def get_recommendation(self, state: Tuple, valid_topic_ids: List[str], 
                          completed_topics: Optional[set] = None,
                          state_vector: Optional[Dict[str, float]] = None) -> Dict:
        """
        Get recommendation using epsilon-greedy policy
        
        Args:
            state: Encoded state (from encode_state)
            valid_topic_ids: List of valid topic IDs (satisfying dependencies)
            completed_topics: Set of completed topic IDs (optional)
            
        Returns:
            Dictionary with recommended topic and metadata
        """
        if completed_topics is None:
            completed_topics = set()
        
        # Apply action masking
        masked_actions = self.mask_actions(valid_topic_ids, completed_topics)
        
        if not masked_actions:
            return {
                'topicId': None,
                'confidence': 0.0,
                'qValue': 0.0,
                'reason': 'No valid topics available (all completed or dependencies not met)'
            }
        
        # Epsilon-greedy: explore or exploit
        if np.random.random() < self.epsilon:
            # Explore: bias towards lower scores if available
            recommended_topic = np.random.choice(masked_actions)
            if state_vector:
                scores = np.array([1.0 - float(state_vector.get(topic_id, 0.0)) for topic_id in masked_actions])
                if np.any(scores > 0):
                    probabilities = scores / scores.sum()
                    recommended_topic = np.random.choice(masked_actions, p=probabilities)
            q_value = self.q_table[state].get(recommended_topic, 0.0)
            
            return {
                'topicId': recommended_topic,
                'confidence': 0.3,  # Low confidence for exploration
                'qValue': q_value,
                'reason': f'Exploration: random selection from {len(masked_actions)} valid topics'
            }
        else:
            # Exploit: choose topic with highest Q-value
            valid_q_values = {
                topic_id: self.q_table[state].get(topic_id, 0.0)
                for topic_id in masked_actions
            }
            
            if not valid_q_values or all(value == 0.0 for value in valid_q_values.values()):
                # Cold start: pick weakest topic if scores provided, else random
                if state_vector:
                    recommended_topic = min(
                        masked_actions,
                        key=lambda topic_id: float(state_vector.get(topic_id, 0.0))
                    )
                    return {
                        'topicId': recommended_topic,
                        'confidence': 0.45,
                        'qValue': 0.0,
                        'reason': 'Cold start: lowest performance topic'
                    }
                recommended_topic = np.random.choice(masked_actions)
                return {
                    'topicId': recommended_topic,
                    'confidence': 0.45,
                    'qValue': 0.0,
                    'reason': 'Cold start: random selection'
                }
            
            # Get topic with highest Q-value
            recommended_topic = max(valid_q_values, key=valid_q_values.get)
            max_q_value = valid_q_values[recommended_topic]
            
            # Calculate confidence using softmax over Q-values
            q_values_list = np.array(list(valid_q_values.values()), dtype=float)
            q_values_list = q_values_list - np.max(q_values_list)
            exp_scores = np.exp(q_values_list)
            probabilities = exp_scores / exp_scores.sum()
            confidence = float(np.max(probabilities))
            
            return {
                'topicId': recommended_topic,
                'confidence': max(0.1, min(0.95, confidence)),
                'qValue': max_q_value,
                'reason': f'Exploitation: highest Q-value ({max_q_value:.2f}) among {len(masked_actions)} valid topics'
            }
    
    def update_q_table(self, state: Tuple, action: str, reward: float, next_state: Tuple):
        """
        Update Q-table using Q-learning update rule
        
        Q(s,a) = Q(s,a) + α[r + γ * max(Q(s',a')) - Q(s,a)]
        
        Args:
            state: Current state
            action: Action taken (topic ID)
            reward: Reward received
            next_state: Next state after taking action
        """
        # Get current Q-value
        current_q = self.q_table[state].get(action, 0.0)
        
        # Get maximum Q-value for next state
        if next_state in self.q_table and self.q_table[next_state]:
            max_next_q = max(self.q_table[next_state].values())
        else:
            max_next_q = 0.0
        
        # Q-learning update rule
        new_q = current_q + self.learning_rate * (
            reward + self.discount_factor * max_next_q - current_q
        )
        
        self.q_table[state][action] = new_q
        
        # Decay epsilon (reduce exploration over time)
        self.epsilon = max(self.min_epsilon, self.epsilon * self.epsilon_decay)
    
    def calculate_reward(self, previous_score: float, new_score: float, 
                        topic_completed: bool = False) -> float:
        """
        Calculate reward based on performance improvement
        
        Args:
            previous_score: Previous topic performance score (0-1)
            new_score: New topic performance score (0-1)
            topic_completed: Whether topic was completed
            
        Returns:
            Reward value
        """
        # Score improvement reward (scaled)
        score_improvement = new_score - previous_score
        improvement_reward = score_improvement * 10  # Scale improvement
        
        # Completion bonus (large positive reward)
        completion_bonus = 20.0 if topic_completed else 0.0
        
        # Small penalty for no improvement or regression
        penalty = -0.5 if score_improvement < 0 else 0.0
        
        total_reward = improvement_reward + completion_bonus + penalty
        
        return total_reward
    
    def train_episode(self, state_vector: Dict[str, float], course_id: str,
                     valid_topic_ids: List[str], completed_topics: set,
                     previous_scores: Dict[str, float],
                     new_scores: Dict[str, float],
                     completed_topic: Optional[str] = None) -> float:
        """
        Train on a single episode (user interaction)
        
        Args:
            state_vector: Current state vector (topic -> score)
            course_id: Course identifier
            valid_topic_ids: Valid topics for recommendation
            completed_topics: Set of completed topics
            previous_scores: Previous topic scores
            new_scores: New topic scores after action
            completed_topic: Topic that was completed (if any)
            
        Returns:
            Total reward for this episode
        """
        # Encode states
        current_state = self.encode_state(state_vector, course_id)
        
        # Get recommendation (this is the action taken)
        recommendation = self.get_recommendation(
            current_state,
            valid_topic_ids,
            completed_topics,
            state_vector=state_vector
        )
        action = recommendation['topicId']
        
        if action is None:
            return 0.0
        
        # Calculate reward
        if action in new_scores and action in previous_scores:
            reward = self.calculate_reward(
                previous_scores[action],
                new_scores[action],
                topic_completed=(completed_topic == action)
            )
        else:
            # Default reward if scores not available
            reward = 0.0
        
        # Encode next state (after action)
        next_state_vector = new_scores.copy()
        next_state = self.encode_state(next_state_vector, course_id)
        
        # Update Q-table
        self.update_q_table(current_state, action, reward, next_state)
        
        self.training_episodes += 1
        
        return reward
    
    def train_batch(self, episodes: List[Dict]) -> Dict:
        """
        Train on a batch of episodes
        
        Args:
            episodes: List of episode dictionaries with training data
            
        Returns:
            Training statistics
        """
        total_reward = 0.0
        episodes_processed = 0
        
        for episode in episodes:
            try:
                reward = self.train_episode(
                    state_vector=episode.get('stateVector', {}),
                    course_id=episode.get('courseId', ''),
                    valid_topic_ids=episode.get('validTopicIds', []),
                    completed_topics=set(episode.get('completedTopics', [])),
                    previous_scores=episode.get('previousScores', {}),
                    new_scores=episode.get('newScores', {}),
                    completed_topic=episode.get('completedTopic')
                )
                total_reward += reward
                episodes_processed += 1
            except Exception as e:
                print(f"Error processing episode: {e}")
                continue
        
        self.total_rewards.append(total_reward)
        
        # Save Q-table periodically
        if episodes_processed > 0:
            self.save_q_table()
        
        return {
            'episodes_processed': episodes_processed,
            'total_reward': total_reward,
            'average_reward': total_reward / episodes_processed if episodes_processed > 0 else 0,
            'epsilon': self.epsilon,
            'q_table_size': len(self.q_table)
        }
    
    def get_q_value(self, state: Tuple, action: str) -> float:
        """Get Q-value for a state-action pair"""
        return self.q_table[state].get(action, 0.0)
    
    def get_state_action_values(self, state: Tuple) -> Dict[str, float]:
        """Get all Q-values for a given state"""
        return dict(self.q_table[state])
    
    def save_q_table(self, filepath: str = 'q_table.json'):
        """Save Q-table to file"""
        try:
            q_table_serializable = {}
            for state_key, actions in self.q_table.items():
                # Convert tuple key to string
                state_str = str(state_key)
                q_table_serializable[state_str] = {
                    str(action): float(q_value)
                    for action, q_value in actions.items()
                }
            
            with open(filepath, 'w') as f:
                json.dump({
                    'q_table': q_table_serializable,
                    'epsilon': self.epsilon,
                    'training_episodes': self.training_episodes,
                    'learning_rate': self.learning_rate,
                    'discount_factor': self.discount_factor
                }, f, indent=2)
            
            print(f"Q-table saved to {filepath}")
        except Exception as e:
            print(f"Error saving Q-table: {e}")
    
    def load_q_table(self, filepath: str = 'q_table.json'):
        """Load Q-table from file"""
        try:
            if not os.path.exists(filepath):
                print(f"Q-table file {filepath} not found. Starting with empty Q-table.")
                return
            
            with open(filepath, 'r') as f:
                data = json.load(f)
            
            q_table_data = data.get('q_table', {})
            
            # Convert back to proper format
            for state_str, actions in q_table_data.items():
                # Convert string back to tuple
                try:
                    # Parse state string: "(course_id, (bin1, bin2, ...))"
                    state_key = eval(state_str)
                    self.q_table[state_key] = {
                        str(action): float(q_value)
                        for action, q_value in actions.items()
                    }
                except:
                    # Fallback: use string as key
                    self.q_table[state_str] = {
                        str(action): float(q_value)
                        for action, q_value in actions.items()
                    }
            
            # Load training parameters
            self.epsilon = data.get('epsilon', self.epsilon)
            self.training_episodes = data.get('training_episodes', 0)
            
            print(f"Q-table loaded from {filepath}. {len(self.q_table)} states loaded.")
        except Exception as e:
            print(f"Error loading Q-table: {e}")
    
    def get_statistics(self) -> Dict:
        """Get training statistics"""
        return {
            'training_episodes': self.training_episodes,
            'epsilon': self.epsilon,
            'q_table_size': len(self.q_table),
            'total_actions': sum(len(actions) for actions in self.q_table.values()),
            'average_reward': np.mean(self.total_rewards) if self.total_rewards else 0.0,
            'learning_rate': self.learning_rate,
            'discount_factor': self.discount_factor
        }

# Global agent instance
_agent = None

def get_agent() -> QLearningAgent:
    """Get or create global agent instance"""
    global _agent
    if _agent is None:
        _agent = QLearningAgent()
    return _agent
