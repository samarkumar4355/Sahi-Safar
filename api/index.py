import os
import sys

# Add project root to sys.path so 'backend' can be imported by Vercel serverless function
root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

from backend.app.main import app
