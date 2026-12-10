#!/usr/bin/env python3
import os

# Check if bot token is available
token = os.environ.get('TELEGRAM_BOT_TOKEN') or os.environ.get('HERMES_TELEGRAM_TOKEN')
print(f'Token available: {bool(token)}')
if token:
    print('Token found in environment')
else:
    print('No token in environment')
    # Check ~/.hermes/.env
    try:
        with open(os.path.expanduser('~/.hermes/.env')) as f:
            for line in f:
                if 'TELEGRAM' in line.upper() and 'TOKEN' in line.upper():
                    print(f'Found in .env: {line.strip()}')
    except Exception as e:
        print(f'Could not read .env: {e}')
