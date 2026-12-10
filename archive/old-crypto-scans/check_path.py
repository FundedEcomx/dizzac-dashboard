#!/usr/bin/env python3
import sys
print('\n'.join(sys.path))
try:
    import hermes_tools
    print(f"hermes_tools: {hermes_tools.__file__}")
except ImportError as e:
    print(f"hermes_tools not available: {e}")
