import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'public', 'database.csv');
const headers = "type,id,title,owner,assigned,priority,start,deadline,descMode,description,completed,notified,timestamp,message";

export async function GET() {
  try {
    if (!fs.existsSync(dbPath) || fs.readFileSync(dbPath, 'utf8').trim() === "") {
      fs.writeFileSync(dbPath, headers + "\n");
      return Response.json({ tasks: [], logs: [] });
    }

    const data = fs.readFileSync(dbPath, 'utf8');
    const lines = data.split('\n').slice(1); // Skip header

    const tasks = [];
    const logs = [];

    lines.forEach(line => {
      if (!line.trim()) return;
      
      // Basic CSV parsing (handles quotes for commas inside descriptions)
      // This regex splits by comma but ignores commas inside quotes
      const parts = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
      const cleanParts = parts.map(p => p.replace(/^"|"$/g, '').replace(/;;/g, ','));

      const type = cleanParts[0];
      if (type === 'task') {
        tasks.push({
          id: cleanParts[1],
          title: cleanParts[2],
          owner: cleanParts[3],
          assigned: cleanParts[4],
          priority: cleanParts[5],
          start: cleanParts[6],
          deadline: cleanParts[7],
          descMode: cleanParts[8],
          description: cleanParts[9],
          completed: cleanParts[10] === 'true',
          notified: cleanParts[11] === 'true'
        });
      } else if (type === 'log') {
        logs.push(`[${cleanParts[12]}] ${cleanParts[13]}`);
      }
    });

    return Response.json({ tasks, logs });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { tasks, logs } = await req.json();
    
    let csvContent = headers + "\n";

    // Convert Tasks to CSV rows
    tasks.forEach(t => {
      // Escape commas in description/title for CSV safety
      const cleanTitle = `"${String(t.title).replace(/"/g, '""').replace(/,/g, ';;')}"`;
      const cleanDesc = `"${String(t.description).replace(/"/g, '""').replace(/,/g, ';;')}"`;
      
      csvContent += `task,${t.id},${cleanTitle},${t.owner},${t.assigned},${t.priority},${t.start},${t.deadline},${t.descMode},${cleanDesc},${t.completed},${t.notified},,\n`;
    });

    // Convert Logs to CSV rows
    logs.forEach(log => {
      // Log format is usually "[Time] Message"
      const match = log.match(/^\[(.*?)\] (.*)$/);
      if (match) {
        const time = match[1];
        const msg = `"${match[2].replace(/"/g, '""').replace(/,/g, ';;')}"`;
        csvContent += `log,,,,,,,,,,,,${time},${msg}\n`;
      }
    });

    fs.writeFileSync(dbPath, csvContent);
    return Response.json({ success: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}