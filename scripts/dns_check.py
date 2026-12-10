#!/usr/bin/env python3
import socket
try:
    ip = socket.gethostbyname('api.telegram.org')
    print(f'Resolved: {ip}')
except Exception as e:
    print(f'FAILED: {e}')
