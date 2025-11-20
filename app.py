from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# ---------------- Disk Scheduling Algorithms ----------------
def fcfs(requests, head):
    seq, total, cur = [], 0, head
    for r in requests:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    return seq, total

def sstf(requests, head):
    req, seq, total, cur = requests.copy(), [], 0, head
    while req:
        closest = min(req, key=lambda x: abs(x - cur))
        seq.append(closest)
        total += abs(closest - cur)
        cur = closest
        req.remove(closest)
    return seq, total

def scan(requests, head, disk_size):
    seq, total, cur = [], 0, head
    left = sorted([r for r in requests if r < head])
    right = sorted([r for r in requests if r >= head])
    for r in right:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    for r in reversed(left):
        seq.append(r)
        total += abs(r - cur)
        cur = r
    return seq, total

def c_scan(requests, head, disk_size):
    seq, total, cur = [], 0, head
    left = sorted([r for r in requests if r < head])
    right = sorted([r for r in requests if r >= head])
    for r in right:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    for r in left:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    return seq, total

def look(requests, head):
    seq, total, cur = [], 0, head
    left = sorted([r for r in requests if r < head])
    right = sorted([r for r in requests if r >= head])
    for r in right:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    for r in reversed(left):
        seq.append(r)
        total += abs(r - cur)
        cur = r
    return seq, total

def c_look(requests, head):
    seq, total, cur = [], 0, head
    left = sorted([r for r in requests if r < head])
    right = sorted([r for r in requests if r >= head])
    for r in right:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    for r in left:
        seq.append(r)
        total += abs(r - cur)
        cur = r
    return seq, total

# ---------------- Routes ----------------
@app.route("/")
def index():
    return render_template("index.html")

# Helper function to compute distance per step
def compute_step_distance(seq, head):
    cur = head
    distances = []
    for r in seq:
        distances.append(abs(r - cur))
        cur = r
    return distances


def count_reversals(seq, head):
    if not seq: return 0
    cur = head
    directions = []
    for r in seq:
        directions.append(1 if r > cur else -1)
        cur = r
    # Count points where direction changes
    reversals = sum(1 for i in range(1, len(directions)) if directions[i] != directions[i-1])


def get_explanation(algo, head, seq):
    explanation = ""
    if algo == "FCFS":
        explanation = f"FCFS services requests in the order they arrive. Starting at {head}, the head moves sequentially through {seq}."
    elif algo == "SSTF":
        explanation = f"SSTF selects the request closest to the current head. Starting at {head}, the head moves to nearest request step by step: {seq}."
    elif algo == "SCAN":
        explanation = f"SCAN moves the head in one direction (like an elevator). Starting at {head}, it first services requests on one side, then reverses."
    elif algo == "C-SCAN":
        explanation = f"C-SCAN moves the head in one direction only. After reaching one end, it jumps back to the other end without servicing requests."
    elif algo == "LOOK":
        explanation = f"LOOK is similar to SCAN but it only goes as far as the last request in each direction."
    elif algo == "C-LOOK":
        explanation = f"C-LOOK is similar to C-SCAN but only jumps between the furthest requests instead of the disk ends."
    return explanation


@app.route("/run", methods=["POST"])
def run_algorithm():
    data = request.json
    disk_size = int(data['disk_size'])
    head = int(data['head'])
    requests = list(map(int, data['requests'].split(',')))
    algo = data['algo']

    if algo == "FCFS": seq, total = fcfs(requests, head)
    elif algo == "SSTF": seq, total = sstf(requests, head)
    elif algo == "SCAN": seq, total = scan(requests, head, disk_size)
    elif algo == "C-SCAN": seq, total = c_scan(requests, head, disk_size)
    elif algo == "LOOK": seq, total = look(requests, head)
    elif algo == "C-LOOK": seq, total = c_look(requests, head)
    else: seq, total = [], 0

    avg = total / len(requests) if requests else 0
    distances = compute_step_distance(seq, head)
    reversals = count_reversals(seq, head)

    return jsonify({
        "sequence": seq,
        "total": total,
        "avg": avg,
        "distances": distances,
        "reversals": reversals,
        "explanation": get_explanation(algo, head, seq)
    })


if __name__ == "__main__":
    app.run(debug=True)
