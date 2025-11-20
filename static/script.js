function toggleMode() {
    const mode = document.querySelector('input[name="mode"]:checked').value;
    const reqInput = document.getElementById("requests");
    const generateBtn = document.getElementById("generateRandom");

    if (mode === "manual") {
        reqInput.disabled = false;
        generateBtn.style.display = "none";
    } else {
        reqInput.disabled = true;
        generateBtn.style.display = "inline-block";
    }
}

function generateRandom() {
    const diskSize = parseInt(document.getElementById("disk_size").value) || 200;
    if (diskSize <= 0) { alert("Disk size must be greater than 0"); return; }

    const head = Math.floor(Math.random() * diskSize);
    const reqCount = Math.floor(Math.random() * 10) + 5; // 5 to 15 requests
    const requests = [];

    for (let i = 0; i < reqCount; i++) {
        requests.push(Math.floor(Math.random() * diskSize));
    }

    document.getElementById("head_pos").value = head;
    document.getElementById("requests").value = requests.join(",");
}

// ------------------ Validation -----------------
function validateInputs() {
    const diskSize = parseInt(document.getElementById("disk_size").value);
    const head = parseInt(document.getElementById("head_pos").value);
    const requests = document.getElementById("requests").value;

    if (isNaN(diskSize) || diskSize <= 0) { alert("Enter valid disk size"); return false; }
    if (isNaN(head) || head < 0 || head >= diskSize) { alert("Head position must be within disk size"); return false; }

    const reqArray = requests.split(",").map(x=>parseInt(x.trim()));
    if (reqArray.some(r => isNaN(r) || r < 0 || r >= diskSize)) {
        alert("All requests must be integers within disk size");
        return false;
    }
    if (reqArray.length === 0) { alert("Provide at least one request"); return false; }

    return true;
}

// ------------------ Visualization -----------------
async function visualize() {
    if (!validateInputs()) return;
    document.getElementById("exportBtn").style.display = "inline-block";

    const data = {
        disk_size: document.getElementById("disk_size").value,
        head: document.getElementById("head_pos").value,
        requests: document.getElementById("requests").value,
        algo: document.getElementById("algo").value
    };

    const response = await fetch("/run", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    });
    const result = await response.json();

    document.getElementById("info").innerHTML =
        `<b>Sequence:</b> ${[data.head, ...result.sequence]}<br>
         <b>Total Seek:</b> ${result.total}<br>
         <b>Average Seek:</b> ${result.avg.toFixed(2)}<br>
         <b>Head Reversals:</b> ${result.reversals}<br><br>
         <b>Explanation:</b> ${result.explanation}`;


    // Clear previous plots
    document.getElementById("plots").innerHTML = "";

    // ---------------- Main Head Movement Graph ----------------
    const div = document.createElement("div");
    div.id = `plot-single`;
    div.style.height = "400px";
    div.style.marginBottom = "30px";
    document.getElementById("plots").appendChild(div);

    const x = Array.from({length: result.sequence.length+1}, (_, i) => i);
    const y = [parseInt(data.head), ...result.sequence];

    Plotly.newPlot(div.id, [{
        x: x,
        y: y,
        mode: 'lines+markers',
        line: {color: 'cyan', width: 3},
        marker: {color: 'orange', size: 8}
    }], {
        title: data.algo,
        xaxis: {title:'Step'},
        yaxis: {title:'Track Number'}
    });

    // ---------------- Seek Distance Bar Chart ----------------
    const distanceDiv = document.createElement("div");
    distanceDiv.id = "distance-plot";
    distanceDiv.style.height = "300px";
    distanceDiv.style.marginBottom = "30px";
    document.getElementById("plots").appendChild(distanceDiv);

    const step_x = Array.from({length: result.distances.length}, (_, i) => i+1);

    Plotly.newPlot(distanceDiv.id, [{
        x: step_x,
        y: result.distances,
        type: 'bar',
        marker: {color: 'limegreen'}
    }], {
        title: `${data.algo} - Seek Distance per Step`,
        xaxis: {title: 'Step'},
        yaxis: {title: 'Seek Distance'}
    });
}


// ------------------ Compare All -----------------
async function compareAll() {
    if (!validateInputs()) return;
    document.getElementById("exportBtn").style.display = "none";

    const algos = ["FCFS","SSTF","SCAN","C-SCAN","LOOK","C-LOOK"];
    const colors = ["blue","green","orange","purple","cyan","magenta"];
    const data = {
        disk_size: document.getElementById("disk_size").value,
        head: document.getElementById("head_pos").value,
        requests: document.getElementById("requests").value,
        algo: ""
    };



    document.getElementById("plots").innerHTML = ""; 
    let results = [];

    for(let i=0;i<algos.length;i++){
        data.algo = algos[i];
        const res = await fetch("/run",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify(data)
        });
        const result = await res.json();
        results.push({
            algo: algos[i],
            total: result.total,
            avg: result.avg.toFixed(2),
            reversals: result.reversals,
            sequence: result.sequence
        });

        const x = Array.from({length: result.sequence.length+1}, (_, j) => j);
        const y = [parseInt(data.head), ...result.sequence];

        const div = document.createElement("div");
        div.id = `plot-${i}`;
        div.style.height = "400px";
        div.style.marginBottom = "20px";
        document.getElementById("plots").appendChild(div);

        Plotly.newPlot(div.id, [{
            x: x,
            y: y,
            mode:'lines+markers',
            line:{color:colors[i], width:3},
            marker:{size:6}
        }],{
            title: algos[i],
            xaxis:{title:'Step'},
            yaxis:{title:'Track Number'}
        });
            const expDiv = document.createElement("div");
    expDiv.style.marginBottom = "25px";
    expDiv.innerHTML = `<i><b>Explanation:</b> ${result.explanation}</i>`;
    document.getElementById("plots").appendChild(expDiv);
    }

    // ---------------- Summary Table ----------------
    let summary = `
        <table border="1" style="border-collapse:collapse; margin-top:20px; width:100%; text-align:center;">
            <tr style="background:#34495e; color:white;">
                <th>Algorithm</th>
                <th>Total Seek Time</th>
                <th>Average Seek Time</th>
                <th>Best</th>
            </tr>
    `;

    const best = results.reduce((prev,curr)=>curr.total<prev.total?curr:prev);

    results.forEach(r=>{
        summary += `
        <tr>
            <td>${r.algo}</td>
            <td>${r.total}</td>
            <td>${r.avg}</td>
            <td>${r.algo === best.algo ? "✅" : ""}</td>
        </tr>`;
    });

    summary += "</table>";

    document.getElementById("info").innerHTML = summary;

}


// function exportGraph() {
//     const plots = document.querySelectorAll("#plots div");
//     plots.forEach((div, index) => {
//         Plotly.toImage(div, {format: 'png', height: 400, width: 700})
//             .then(function(url) {
//                 const a = document.createElement("a");
//                 a.href = url;
//                 a.download = `${div.id}.png`;
//                 a.click();
//             });
//     });
// }

function exportGraph() {
    let plots = document.getElementById("plots");

    if (!plots.children.length) {
        alert("No graph to export!");
        return;
    }

    let graphDiv = plots.lastElementChild;

    Plotly.downloadImage(graphDiv, {
        format: "png",
        filename: "disk_scheduling_graph",
        height: 600,
        width: 1000
    });
}