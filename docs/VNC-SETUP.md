# VNC Support for Remote Browser Viewing

## Overview

VNC (Virtual Network Computing) allows you to view and interact with browser sessions remotely during test execution.

## Quick Start

### Option 1: Docker Compose with VNC

```bash
# Build VNC-enabled image
npm run vnc:build

# Run tests with VNC
npm run docker:vnc

# Access via web browser
open http://localhost:8080
```

### Option 2: Manual VNC Setup

```bash
# Build VNC Docker image
docker build -f Dockerfile.vnc -t nexusai-tests-vnc .

# Run with VNC
docker run -p 5900:5900 -p 8080:8080 nexusai-tests-vnc

# Connect via VNC client to localhost:5900
```

## VNC Access Methods

### 1. Web Browser (Recommended)
- URL: `http://localhost:8080`
- No additional software needed
- Works on any device with web browser

### 2. VNC Client
- Host: `localhost`
- Port: `5900`
- Password: None (disabled for testing)

### 3. VNC Clients by Platform

**Windows:**
- TightVNC Viewer
- RealVNC Viewer
- UltraVNC

**macOS:**
- Built-in Screen Sharing (Finder → Go → Connect to Server → vnc://localhost:5900)
- RealVNC Viewer

**Linux:**
- Remmina
- TigerVNC
- Vinagre

## Configuration

### Environment Variables

```bash
# Enable VNC mode
VNC_ENABLED=true

# VNC settings
VNC_PORT=5900
VNC_RESOLUTION=1280x720x24
DISPLAY=:99
```

### Playwright Configuration

VNC mode automatically configures:
- Headless: `false` (visible browser)
- Display: `:99` (virtual display)
- Browser args: VNC-compatible flags

## Use Cases

### 1. Debug Test Failures
```bash
# Run specific test with VNC
docker run -p 5900:5900 nexusai-tests-vnc npm test -- login.spec.ts

# Watch test execution in real-time
# Connect to localhost:5900
```

### 2. Demo Test Automation
```bash
# Run tests for demonstration
npm run docker:vnc

# Share screen via http://localhost:8080
```

### 3. Remote Test Monitoring
```bash
# Run on remote server
docker-compose -f docker-compose.vnc.yml up

# Access from anywhere via VNC
```

### 4. CI/CD with Visual Debugging
```bash
# Jenkins/CI with VNC
docker run -d -p 5900:5900 nexusai-tests-vnc
# Tests run with visual access for debugging
```

## Docker Compose Services

### nexusai-tests-vnc
- Runs test framework with VNC server
- Port 5900: VNC server
- Port 4444: Selenium Grid (if needed)

### vnc-viewer
- Web-based VNC client
- Port 8080: Web interface
- Connects to test container automatically

## Security Notes

⚠️ **Important**: VNC is configured without password for testing convenience.

**For production use:**
1. Enable VNC password
2. Use VPN or secure network
3. Limit port access
4. Consider SSH tunneling

## Troubleshooting

### VNC Connection Issues
```bash
# Check if VNC server is running
docker exec -it <container> ps aux | grep x11vnc

# Check VNC port
docker port <container> 5900
```

### Display Issues
```bash
# Verify X server
docker exec -it <container> echo $DISPLAY

# Check Xvfb process
docker exec -it <container> ps aux | grep Xvfb
```

### Browser Not Visible
```bash
# Ensure headless is false
export HEADLESS=false

# Check browser launch args
docker logs <container>
```

## Performance Tips

1. **Lower resolution** for better performance:
   ```bash
   VNC_RESOLUTION=1024x768x16
   ```

2. **Limit frame rate** for slower connections:
   ```bash
   # Add to x11vnc args: -wait 100
   ```

3. **Use compression**:
   ```bash
   # VNC client: Enable compression
   ```

## Integration Examples

### Jenkins Pipeline
```groovy
stage('Visual Tests') {
    steps {
        sh 'docker run -d -p 5900:5900 --name vnc-tests nexusai-tests-vnc'
        sh 'sleep 10' // Wait for VNC to start
        // Tests run with VNC access available
        sh 'docker stop vnc-tests && docker rm vnc-tests'
    }
}
```

### GitHub Actions
```yaml
- name: Run tests with VNC
  run: |
    docker run -d -p 5900:5900 nexusai-tests-vnc
    # VNC available at runner IP:5900
```

## Commands Summary

```bash
# Build VNC image
npm run vnc:build

# Run with VNC (Docker Compose)
npm run docker:vnc

# Access via web
open http://localhost:8080

# Access via VNC client
# Connect to localhost:5900
```

---

**Remote Browser Viewing with VNC Support**