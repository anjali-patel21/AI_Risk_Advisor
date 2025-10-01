(function(){
  const askBtn = document.getElementById('askBtn');
  const queryEl = document.getElementById('query');
  const resultEl = document.getElementById('result');

  function setLoading(loading){
    askBtn.disabled = loading;
    askBtn.textContent = loading ? 'Thinking...' : 'Get AI Risk Guidance';
  }

  function escapeHtml(unsafe) {
    if(!unsafe) return '';
    return unsafe
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  // Try to extract a ```json ... ``` block or a top-level JSON object from text
  function extractJsonBlock(text){
    if(!text) return null;
    const fenceMatch = /```json\s*([\s\S]*?)```/i.exec(text);
    if(fenceMatch){
      try{ return JSON.parse(fenceMatch[1]); }catch(e){ return null; }
    }

    // fallback: find first { ... } balanced block
    const start = text.indexOf('{');
    if(start === -1) return null;
    let depth = 0;
    for(let i=start;i<text.length;i++){
      if(text[i] === '{') depth++;
      else if(text[i] === '}') depth--;
      if(depth === 0){
        const candidate = text.slice(start, i+1);
        try{ return JSON.parse(candidate); }catch(e){ return null; }
      }
    }
    return null;
  }

  function extractNumberedList(text){
    const items = [];
    const re = /^\s*\d+\.\s+(.*)$/gm;
    let m;
    while((m = re.exec(text)) !== null){
      items.push(m[1].trim());
    }
    return items;
  }

  function extractBulletedList(text){
    const items = [];
    const re = /^\s*[-*•]\s+(.*)$/gm;
    let m;
    while((m = re.exec(text)) !== null){
      items.push(m[1].trim());
    }
    return items;
  }

  function detectRegulations(text){
    const regs = [];
    const known = [
      {key:'EU AI Act', kw:['eu ai act','ai act','regulation (eu) 2024','regulation (eu) 2024/1689','ai act']},
      {key:'GDPR', kw:['gdpr','general data protection regulation']},
      {key:'HIPAA', kw:['hipaa']},
      {key:'Consumer Protection Laws', kw:['consumer protection','consumer law']},
    ];
    const low = (text||'').toLowerCase();
    for(const r of known){
      for(const k of r.kw){ if(low.includes(k)){ regs.push(r.key); break; } }
    }
    return regs;
  }

  function renderJsonAsTable(obj){
    if(Array.isArray(obj)){
      if(obj.length === 0) return '<div>No data</div>';
      // assume array of objects
      const keys = Array.from(obj.reduce((acc,cur)=>{ if(typeof cur === 'object' && cur) Object.keys(cur).forEach(k=>acc.add(k)); return acc; }, new Set()));
      const header = keys.map(k=>`<th>${escapeHtml(k)}</th>`).join('');
      const rows = obj.map(row=>{
        const cols = keys.map(k=>`<td>${escapeHtml(String(row[k] ?? ''))}</td>`).join('');
        return `<tr>${cols}</tr>`;
      }).join('');
      return `<table style="width:100%; border-collapse:collapse;" border="1"><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table>`;
    }
    if(typeof obj === 'object' && obj !== null){
      const rows = Object.keys(obj).map(k=>`<tr><th style="text-align:left;padding:6px;vertical-align:top">${escapeHtml(k)}</th><td style="padding:6px">${escapeHtml(JSON.stringify(obj[k], null, 2))}</td></tr>`).join('');
      return `<table style="width:100%; border-collapse:collapse;" border="1"><tbody>${rows}</tbody></table>`;
    }
    return `<div>${escapeHtml(String(obj))}</div>`;
  }

  function buildResultLayout(rawText, sources){
    // Summary (first paragraph)
    const paragraphs = (rawText||'').split(/\n\s*\n/);
    const summary = paragraphs.length ? paragraphs[0].trim() : '';

    // JSON block
    const jsonObj = extractJsonBlock(rawText);

    // Remove JSON block from display text if present
    let displayText = rawText;
    if(jsonObj){
      displayText = displayText.replace(/```json[\s\S]*?```/i, '');
      // also remove standalone JSON candidate
      const firstBrace = displayText.indexOf('{');
      if(firstBrace !== -1){
        // try to remove balanced braces block
        let depth=0; let endIdx=-1;
        for(let i=firstBrace;i<displayText.length;i++){
          if(displayText[i]==='{') depth++;
          else if(displayText[i]==='}') depth--;
          if(depth===0){ endIdx=i; break; }
        }
        if(endIdx!==-1) displayText = (displayText.slice(0,firstBrace) + displayText.slice(endIdx+1)).trim();
      }
    }

    // Extract lists
    const checklist = extractNumberedList(rawText);
    const bullets = extractBulletedList(rawText);
    const regs = detectRegulations(rawText);

    // Recommended next steps: prefer bullets, else numbered list after keywords
    let recommended = bullets.length ? bullets : checklist.slice(0,5);

    // Build HTML
    let html = '';

    // AI Risk Analysis header + summary
    html += `<div style="margin-bottom:16px; padding:14px; border-radius:8px; background:#f8fafc; border:1px solid #e6eef8"><h3>AI Risk Analysis</h3><div>${escapeHtml(summary)}</div></div>`;

    // Main answer (cleaned)
    html += `<h3>Answer</h3><div class="answer">${escapeHtml(displayText)}</div>`;

    // JSON table
    if(jsonObj){
      html += `<h3 style="margin-top:18px">Risk Register (Structured)</h3>`;
      html += renderJsonAsTable(jsonObj);
    }

    // Compliance Checklist
    if(checklist && checklist.length){
      html += `<div style="margin-top:18px; padding:16px; border-radius:8px; border:1px solid #e6eef8; background:#fff"><h4>Compliance Checklist</h4><ol>`;
      checklist.forEach(it=> html += `<li style="margin:6px 0">${escapeHtml(it)}</li>`);
      html += `</ol></div>`;
    }

    // Applicable Regulations
    if(regs && regs.length){
      html += `<div style="margin-top:18px; padding:16px; border-radius:8px; border:1px solid #e6eef8; background:#fff"><h4>Applicable Regulations</h4><div>`;
      regs.forEach(r=> html += `<span style="display:inline-block;margin:6px;padding:6px 10px;border-radius:999px;background:#eef2ff;color:#1e3a8a">${escapeHtml(r)}</span>`);
      html += `</div></div>`;
    }

    // Recommended Next Steps
    if(recommended && recommended.length){
      html += `<div style="margin-top:18px; padding:16px; border-radius:8px; border:1px solid #e6eef8; background:#fff"><h4>Recommended Next Steps</h4><ul>`;
      recommended.forEach(it=> html += `<li style="margin:6px 0">${escapeHtml(it)}</li>`);
      html += `</ul></div>`;
    }

    // Sources
    if(sources && sources.length){
      html += `<h4 style="margin-top:18px">Sources</h4><ul>` + sources.map(s=>`<li>${escapeHtml(s)}</li>`).join('') + `</ul>`;
    }

    return html;
  }

  async function ask(query){
    setLoading(true);
    resultEl.innerHTML = '';
    try{
      const res = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      if(!res.ok){
        const err = await res.json();
        resultEl.innerHTML = `<div style="color:red">Error: ${escapeHtml(err.detail || 'Unknown')}</div>`;
        setLoading(false);
        return;
      }
      const data = await res.json();
      const html = buildResultLayout(data.answer || '', data.sources || []);
      resultEl.innerHTML = html;
    }catch(e){
      resultEl.innerHTML = `<div style="color:red">Request failed: ${escapeHtml(e.message || String(e))}</div>`;
    }finally{
      setLoading(false);
    }
  }

  askBtn.addEventListener('click', ()=>{
    const q = queryEl.value.trim();
    if(!q) return alert('Please enter a question');
    ask(q);
  });

  document.getElementById('examples').addEventListener('click', (e)=>{
    const chip = e.target.closest('.chip');
    if(!chip) return;
    const q = chip.getAttribute('data-q') || '';
    document.getElementById('query').value = q;
  });

})();