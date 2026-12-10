#!/bin/bash
python3 -c "
import sys
try:
    import requests
    print('requests library available')
except ImportError:
    print('requests NOT available')
    import urllib.request
    import socket
    
    original_getaddrinfo = socket.getaddrinfo
    
    def patched_getaddrinfo(host, port, *args, **kwargs):
        import subprocess
        try:
            result = subprocess.run(['host', host], capture_output=True, text=True, timeout=5)
            if result.returncode == 0:
                for line in result.stdout.split('\n'):
                    if 'has address' in line:
                        ip = line.split('has address')[1].strip()
                        return [(socket.AF_INET, socket.SOCK_STREAM, 6, '', (ip, port))]
        except:
            pass
        return original_getaddrinfo(host, port, *args, **kwargs)
    
    socket.getaddrinfo = patched_getaddrinfo
    print('Patched getaddrinfo with host fallback')
    
    try:
        info = socket.getaddrinfo('api.telegram.org', 443)
        print(f'Resolved: {info}')
    except Exception as e:
        print(f'Still failed: {e}')
" 2>&1