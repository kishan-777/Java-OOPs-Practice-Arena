import subprocess
import re
import sys
import time

sys.stdout.reconfigure(encoding='utf-8')

cmd = [r'C:\Users\Kishan\.gemini\antigravity\scratch\java-leetcode-practice\cloudflared.exe', 'tunnel', '--url', 'http://localhost:5173']
print("Starting Cloudflare Tunnel persistent process...")

proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)

with open('cf_active_link.txt', 'w', encoding='utf-8') as f:
    while True:
        line = proc.stdout.readline()
        if not line:
            break
        print("CF:", line, end="", flush=True)
        if "trycloudflare.com" in line:
            match = re.search(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', line)
            if match:
                url = match.group(0)
                print("\n==========================================")
                print("FOUND CLOUDFLARE URL:", url)
                print("==========================================\n")
                f.write(url + "\n")
                f.flush()
