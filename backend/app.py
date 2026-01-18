from flask import Flask, request, jsonify

import datetime

app = Flask(__name__)

def extract_metadata(sentence):
    """
    Enhanced NLP to extract task details with date resolution.
    """
    raw_sentence = sentence
    sentence = sentence.lower()
    now = datetime.datetime.now()
    
    # 1. DETECT PRIORITY
    priority = ""
    if any(word in sentence for word in ["urgent", "asap", "important", "high", "critical", "immediately"]):
        priority = "High"
    elif any(word in sentence for word in ["medium", "soon", "moderate"]):
        priority = "Medium"
    elif "low" in sentence:
        priority = "Low"
    
    # 2. DETECT DUE DATE (Resolved)
    due_date = ""
    if "today" in sentence:
        due_date = now.strftime("%Y-%m-%d")
    elif "tomorrow" in sentence:
        due_date = (now + datetime.timedelta(days=1)).strftime("%Y-%m-%d")
    else:
        # Detect days of week
        days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
        for i, day in enumerate(days):
            if day in sentence:
                # Find next occurrence of this day
                days_ahead = i - now.weekday()
                if days_ahead <= 0: # Target day already happened this week
                    days_ahead += 7
                target_date = now + datetime.timedelta(days=days_ahead)
                due_date = target_date.strftime("%Y-%m-%d")
                break

    # 3. DETECT TAGS
    tags_list = []
    tag_keywords = {
        "Work": ["email", "report", "meeting", "office", "call", "project", "submit", "presentation"],
        "Personal": ["buy", "grocery", "gym", "workout", "home", "family", "dinner", "gift"],
        "Finance": ["pay", "bill", "invoice", "bank", "rent", "money", "tax"],
        "Health": ["doctor", "dentist", "pharmacy", "medicine", "appointment"],
    }
    for tag, keywords in tag_keywords.items():
        if any(kw in sentence for kw in keywords):
            tags_list.append(tag)
    
    tags = ", ".join(tags_list)
    
    # 4. GENERATE TITLE & DESCRIPTION
    words = raw_sentence.split()
    title = ""
    if words:
        title = " ".join(words[:5])
    description = raw_sentence

    # 5. DETECT ASSIGNEE
    assignee = ""
    if words:
        first_word = words[0].lower()
        skip_words = ["buy", "finish", "submit", "complete", "remind", "call", "meeting", "please", "urgent", "note", "schedule"]
        if first_word not in skip_words and len(words) > 1:
            if words[0][0].isupper():
                assignee = words[0]

    return {
        "title": title,
        "description": description,
        "priority": priority or "Medium",
        "due_date": due_date,
        "tags": tags,
        "assignee": assignee
    }

@app.route('/process', methods=['POST'])
def process_text():
    data = request.get_json()
    raw_text = data.get('sentence', '') 
    
    result = extract_metadata(raw_text)
    return jsonify(result)

if __name__ == '__main__':
    app.run(port=5000)
