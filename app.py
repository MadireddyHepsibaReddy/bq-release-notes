import os
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
FALLBACK_FILE = "fallback_feed.xml"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    source = "live"
    xml_data = None
    
    try:
        # Fetch the live XML feed with a timeout of 8 seconds
        response = requests.get(FEED_URL, timeout=8)
        if response.status_code == 200:
            xml_data = response.content
        else:
            print(f"Live feed returned status code {response.status_code}")
    except Exception as e:
        print(f"Error fetching live feed: {e}")
    
    # If fetch failed, try to read the local fallback file
    if xml_data is None:
        if os.path.exists(FALLBACK_FILE):
            try:
                with open(FALLBACK_FILE, 'rb') as f:
                    xml_data = f.read()
                source = "local_fallback"
            except Exception as e:
                print(f"Error reading fallback file: {e}")
        else:
            print(f"Fallback file not found at {FALLBACK_FILE}")

    if xml_data is None:
        return jsonify({
            'success': False,
            'error': "Could not load feed data from live feed or local fallback.",
            'source': "none"
        }), 500

    try:
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            title_text = title.text if title is not None else ''
            
            updated = entry.find('atom:updated', ns)
            updated_text = updated.text if updated is not None else ''
            
            link = entry.find("atom:link[@rel='alternate']", ns)
            if link is None:
                link = entry.find("atom:link", ns)
            link_href = link.attrib.get('href', '') if link is not None else ''
            
            content = entry.find('atom:content', ns)
            content_html = content.text if content is not None else ''
            
            entries.append({
                'title': title_text,
                'updated': updated_text,
                'link': link_href,
                'content': content_html
            })
            
        return jsonify({
            'success': True,
            'source': source,
            'entries': entries
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f"Failed to parse XML: {str(e)}",
            'source': source
        }), 500

if __name__ == '__main__':
    # Start the server on host 0.0.0.0 and port 5000
    app.run(debug=True, host='127.0.0.1', port=5000)
