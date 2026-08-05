import subprocess
import time
import sys

sys.stdout.reconfigure(encoding='utf-8')

cmd = ["npx", "localtunnel", "--port", "5173"]
print("Starting tunnel command:", " ".join(cmd))

proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, shell=True)

with open("public_tunnel_info.txt", "w", encoding="utf-8") as f:
    f.write("Tunnel started...\n")
    f.flush()
    while True:
        line = proc.stdout.readline()
        if not line:
            break
        print("TUNNEL LOG:", line, end="")
        f.write(line)
        f.flush()
