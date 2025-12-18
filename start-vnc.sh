#!/bin/bash

# Start Xvfb
Xvfb :99 -screen 0 1280x720x24 &

# Start window manager
fluxbox &

# Start VNC server
x11vnc -display :99 -nopw -listen localhost -xkb -ncache 10 -ncache_cr -forever &

# Wait for VNC to start
sleep 2

# Run tests
npm test