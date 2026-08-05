import subprocess
import sys
import time

sys.stdout.reconfigure(encoding='utf-8')

cmd = ["npx", "localtunnel", "--port", "5173", "--subdomain", "java-oops-kishan"]
print("Starting live tunnel with allowedHosts enabled...")

p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, shell=True)

with open("live_url.txt", "w", encoding="utf-8") as f:
    while True:
        line = p.stdout.readline()
        if not line:
            break
        print("LIVE TUNNEL:", line, end="", flush=True)
        f.write(line)
        f.flush()
