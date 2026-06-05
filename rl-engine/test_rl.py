"""
Test script for Q-learning agent
"""
from qlearning import QLearningAgent
import json

def test_state_encoding():
    """Test state encoding"""
    agent = QLearningAgent()
    
    state_vector = {
        "ARRAY_1D": 0.75,
        "STACK": 0.2,
        "QUEUE": 0.3
    }
    
    state = agent.encode_state(state_vector, "C_PROGRAMMING")
    print(f"State vector: {state_vector}")
    print(f"Encoded state: {state}")
    print(f"State type: {type(state)}")
    print()

def test_action_masking():
    """Test action masking"""
    agent = QLearningAgent()
    
    valid_topics = ["STACK", "QUEUE", "RECURSION", "ARRAY_1D"]
    completed_topics = {"ARRAY_1D"}
    
    masked = agent.mask_actions(valid_topics, completed_topics)
    print(f"Valid topics: {valid_topics}")
    print(f"Completed topics: {completed_topics}")
    print(f"Masked actions: {masked}")
    print()

def test_recommendation():
    """Test recommendation generation"""
    agent = QLearningAgent()
    
    state_vector = {
        "ARRAY_1D": 0.75,
        "STACK": 0.2
    }
    state = agent.encode_state(state_vector, "C_PROGRAMMING")
    
    valid_topics = ["STACK", "QUEUE"]
    completed_topics = {"ARRAY_1D"}
    
    recommendation = agent.get_recommendation(state, valid_topics, completed_topics)
    print(f"Recommendation: {json.dumps(recommendation, indent=2)}")
    print()

def test_q_learning_update():
    """Test Q-learning update"""
    agent = QLearningAgent()
    
    state_vector1 = {"ARRAY_1D": 0.5}
    state1 = agent.encode_state(state_vector1, "C_PROGRAMMING")
    
    state_vector2 = {"ARRAY_1D": 0.75}
    state2 = agent.encode_state(state_vector2, "C_PROGRAMMING")
    
    action = "STACK"
    reward = 5.0
    
    q_before = agent.get_q_value(state1, action)
    print(f"Q-value before update: {q_before}")
    
    agent.update_q_table(state1, action, reward, state2)
    
    q_after = agent.get_q_value(state1, action)
    print(f"Q-value after update: {q_after}")
    print()

def test_reward_calculation():
    """Test reward calculation"""
    agent = QLearningAgent()
    
    # Score improvement
    reward1 = agent.calculate_reward(0.4, 0.75, False)
    print(f"Reward (0.4 -> 0.75, not completed): {reward1}")
    
    # Completion bonus
    reward2 = agent.calculate_reward(0.4, 1.0, True)
    print(f"Reward (0.4 -> 1.0, completed): {reward2}")
    
    # Score decrease
    reward3 = agent.calculate_reward(0.8, 0.6, False)
    print(f"Reward (0.8 -> 0.6, not completed): {reward3}")
    print()

if __name__ == "__main__":
    print("=" * 50)
    print("Q-Learning Agent Tests")
    print("=" * 50)
    print()
    
    print("1. State Encoding Test")
    print("-" * 50)
    test_state_encoding()
    
    print("2. Action Masking Test")
    print("-" * 50)
    test_action_masking()
    
    print("3. Recommendation Test")
    print("-" * 50)
    test_recommendation()
    
    print("4. Q-Learning Update Test")
    print("-" * 50)
    test_q_learning_update()
    
    print("5. Reward Calculation Test")
    print("-" * 50)
    test_reward_calculation()
    
    print("=" * 50)
    print("All tests completed!")
    print("=" * 50)

