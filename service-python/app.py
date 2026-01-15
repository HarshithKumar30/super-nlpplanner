from flask import Flask, request, jsonify
import dateparser
import re

app = Flask(__name__)

@app.route('/process', methods=['POST'])
def process_text():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Invalid JSON'}), 400
        
    text = data.get('text', '')

    # Find date
    date_obj = dateparser.parse(text)
    due_date = date_obj.strftime('%Y-%m-%d') if date_obj else None

    # Check priority
    priority = 'Normal'
    if re.search(r'\b(urgent|asap)\b', text, re.IGNORECASE):
        priority = 'High'

    return jsonify({
        'task': text,
        'due_date': due_date,
        'priority': priority
    })

if __name__ == '__main__':
    app.run(port=5000)
