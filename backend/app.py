#!/usr/bin/env python3
"""
VaaS Desktop Application
Launches the FastAPI server and opens a native window
"""
import threading
import time
import webview
import uvicorn
from main import app

def start_server():
    """Start the FastAPI server in a background thread"""
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")

if __name__ == "__main__":
    # Start server in background thread
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()
    
    # Wait for server to start
    time.sleep(2)
    
    # Create native window
    webview.create_window(
        "VaaS - Glass Box Valuation Engine",
        "http://127.0.0.1:8000",
        width=1400,
        height=900,
        resizable=True,
        fullscreen=False
    )
    
    webview.start()
