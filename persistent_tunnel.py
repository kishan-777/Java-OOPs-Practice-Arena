import subprocess
import time
import sys

sys.stdout.reconfigure(encoding='utf-8')

SUBDOMAIN = "java-oops-practice-kishan"
PORT = "5173"

def run_tunnel():
    while True:
        print(f"Starting localtunnel on port {PORT} with subdomain {SUBDOMAIN}...")
        cmd = f"npx localtunnel --port {PORT} --subdomain {SUBDOMAIN}"
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, shell=True)
        
        while True:
            line = proc.stdout.readline()
            if not line:
                break
            print("TUNNEL:", line.strip(), flush=True)
            with open("active_tunnel_url.txt", "w", encoding="utf-8") as f:
                f.write(line.strip() + "\n")
                
        print("Tunnel process disconnected. Restarting in 3 seconds...")
        time.sleep(3)

if __name__ == '__main__':
    run_tunnel()
