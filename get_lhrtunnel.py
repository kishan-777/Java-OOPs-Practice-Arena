import subprocess
import re
import time

cmd = ["ssh", "-o", "StrictHostKeyChecking=no", "-R", "80:localhost:5173", "localhost.run"]
print("Launching localhost.run SSH tunnel...")

proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)

with open("lhr_tunnel.txt", "w", encoding="utf-8") as f:
    while True:
        line = proc.stdout.readline()
        if not line:
            break
        print("LHR:", line, end="")
        f.write(line)
        f.flush()
