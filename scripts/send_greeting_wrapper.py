#!/usr/bin/env python3
import os

# Read token directly from .env file
with open('/Users/DylansTemple/.hermes/.env') as f:
    for line in f:
        if line.startswith('TELEGRAM_BOT_TOKEN='):
            token = line.split('=', 1)[1].strip()
            os.environ['TELEGRAM_BOT_TOKEN'] = token
            print(f"Token loaded, length: {len(token)}")
            break
    else:
        print("Token not found in .env")
        exit(1)

# Now run the sender
exec(open('/Users/DylansTemple/Desktop/Dizzac-Workspace/scripts/send_greeting.py').read())
