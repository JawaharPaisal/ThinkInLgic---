from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import json
import os
from dotenv import load_dotenv
from qlearning import get_agent, QLearningAgent

load_dotenv()

app = Flask(__name__)
CORS(app)

# Initialize Q-learning agent
agent = get_agent()

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'OK',
        'message': 'RL Engine is running',
        'statistics': agent.get_statistics()
    })

@app.route('/recommend', methods=['POST'])
def recommend():
    """
    Get topic recommendation for a user
    
    Request Body:
    {
        "userId": "U1001",
        "courseId": "C_PROGRAMMING",
        "stateVector": {
            "ARRAY_1D": 0.75,
            "STACK": 0.2,
            "QUEUE": 0.3
        },
        "validTopicIds": ["STACK", "QUEUE", "RECURSION"],
        "completedTopics": ["ARRAY_1D"]
    }
    """
    try:
        data = request.json
        userId = data.get('userId')
        courseId = data.get('courseId')
        stateVector = data.get('stateVector', {})
        validTopicIds = data.get('validTopicIds', [])
        completedTopics = set(data.get('completedTopics', []))
        
        if not validTopicIds:
            return jsonify({
                'error': 'No valid topics available for recommendation'
            }), 400
        
        # Encode state
        state = agent.encode_state(stateVector, courseId)
        
        # Get recommendation with action masking
        recommendation = agent.get_recommendation(
            state,
            validTopicIds,
            completedTopics,
            state_vector=stateVector
        )
        
        return jsonify({
            'recommendedTopicId': recommendation['topicId'],
            'confidence': recommendation['confidence'],
            'qValue': recommendation['qValue'],
            'reason': recommendation['reason'],
            'stateVector': stateVector,
            'state': str(state)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/update', methods=['POST'])
def update():
    """
    Update Q -table with a single experience
    
    Request Body:
    {
        "userId": "U1001",
        "courseId": "C_PROGRAMMING",
        "stateVector": {...},
        "action": "STACK",
        "reward": 5.0,
        "nextStateVector": {...},
        "topicCompleted": false
    }
    """
    try:
        data = request.json
        courseId = data.get('courseId')
        stateVector = data.get('stateVector', {})
        action = data.get('action')
        reward = data.get('reward', 0.0)
        nextStateVector = data.get('nextStateVector', {})
        
        # Encode states
        state = agent.encode_state(stateVector, courseId)
        nextState = agent.encode_state(nextStateVector, courseId)
        
        # Update Q-table
        agent.update_q_table(state, action, reward, nextState)
        
        return jsonify({
            'message': 'Q-table updated successfully',
            'qValue': agent.get_q_value(state, action)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/train', methods=['POST'])
def train():
    """
    Train agent on batch of episodes
    
    Request Body:
    {
        "episodes": [
            {
                "stateVector": {...},
                "courseId": "C_PROGRAMMING",
                "validTopicIds": [...],
                "completedTopics": [...],
                "previousScores": {...},
                "newScores": {...},
                "completedTopic": "STACK"
            }
        ]
    }
    """
    try:
        data = request.json
        episodes = data.get('episodes', [])
        
        if not episodes:
            return jsonify({'error': 'No episodes provided'}), 400
        
        # Train on batch
        stats = agent.train_batch(episodes)
        
        return jsonify({
            'message': f'Training completed for {stats["episodes_processed"]} episodes',
            'statistics': stats
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/calculate-reward', methods=['POST'])
def calculate_reward():
    """
    Calculate reward for a state transition
    
    Request Body:
    {
        "previousScore": 0.4,
        "newScore": 0.75,
        "topicCompleted": false
    }
    """
    try:
        data = request.json
        previousScore = data.get('previousScore', 0.0)
        newScore = data.get('newScore', 0.0)
        topicCompleted = data.get('topicCompleted', False)
        
        reward = agent.calculate_reward(previousScore, newScore, topicCompleted)
        
        return jsonify({
            'reward': reward,
            'scoreImprovement': newScore - previousScore,
            'completionBonus': 20.0 if topicCompleted else 0.0
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/statistics', methods=['GET'])
def statistics():
    """Get agent statistics"""
    try:
        stats = agent.get_statistics()
        return jsonify(stats)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/q-value', methods=['POST'])
def get_q_value():
    """
    Get Q-value for a state-action pair
    
    Request Body:
    {
        "stateVector": {...},
        "courseId": "C_PROGRAMMING",
        "action": "STACK"
    }
    """
    try:
        data = request.json
        stateVector = data.get('stateVector', {})
        courseId = data.get('courseId')
        action = data.get('action')
        
        state = agent.encode_state(stateVector, courseId)
        q_value = agent.get_q_value(state, action)
        
        return jsonify({
            'qValue': q_value,
            'state': str(state),
            'action': action
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/reset', methods=['POST'])
def reset():
    """Reset Q-table (use with caution)"""
    try:
        global agent
        agent = QLearningAgent()
        return jsonify({'message': 'Q-table reset successfully'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    debug = os.getenv('DEBUG', 'False').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)
