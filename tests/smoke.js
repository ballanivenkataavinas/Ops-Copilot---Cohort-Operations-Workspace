/* Prints the output of the data and logic module so you can read it. Run: node tests/smoke.js */
var O=require('../js/data.js');
var now=Date.now(),H=O.H;
var S=O.buildStudents();
var st=O.seedState(now);
var cnt={Confirmed:0,Watch:0,Clear:0};S.forEach(s=>cnt[O.warnStatus(s)]++);
console.log('warn',JSON.stringify(cnt),'flagged',S.filter(O.isFlagged).length);
console.log('batch att',O.BATCHES.map(b=>b.id+':'+Math.round(O.avg(S.filter(s=>s.batch===b.id).map(O.attPct)))).join(' '));
console.log('colleges',O.COLLEGES.map(c=>c+':'+S.filter(s=>s.college===c).length).join(' | '));
// guard
var g=O.runChecks(st.f['gd-in'],50,S);console.log('guard errors',g.errors,'warns',g.warns,'issues',g.issues.map(i=>i.line+':'+i.msg).join(' ; '));
var clean=O.cleanSheet(S);var g2=O.runChecks(clean,50,S);console.log('clean errors',g2.errors,'warns',g2.warns);
// gate
var rel=O.clone(st.release);
console.log('gate dirty',O.gateStatus(g,rel,st.f['gd-in']).step);
console.log('gate clean',O.gateStatus(g2,rel,clean).step);
console.log('canApprove same',O.canApprove('You','you',{rows:1,max:1,roster:1}).why);
console.log('canApprove ok',O.canApprove('You','Mr Rao',{rows:1,max:1,roster:1}).ok);
var fp=O.sheetFingerprint(clean);rel.approval={fp:fp,by:'Mr Rao'};console.log('gate approved',O.gateStatus(g2,rel,clean).step);
console.log('gate after edit',O.gateStatus(O.runChecks(clean.replace('Aarav','Aaraw'),50,S),rel,clean.replace(/\n.*$/,'\nX')).step);
rel.released={fp:fp};console.log('gate released',O.gateStatus(g2,rel,clean).step);
// registrations
var rg=O.checkRegistrations(st.f['rg-in'],S);console.log('reg counts',JSON.stringify(rg.counts),'errors',rg.errors);
rg.issues.forEach(i=>console.log('  r'+i.line,i.sev,i.who,'-',i.msg));
console.log('seats',rg.seats.map(s=>s.b.id+' left '+s.left+' assigned '+s.assigned).join(', '));
console.log('csv lines',O.registrationsCsv(rg.rows).split('\n').length);
// run sheet
var c={students:S,tickets:st.tickets,mentors:st.mentors,clock:st.clock,now:now,outcomes:st.outcomes,done:{},manual:[],gate:{step:'blocked',errors:g.errors,test:'Test 2',reviewer:''},regIssues:rg.counts.fix+rg.counts.dup+rg.counts.wait,partnerSent:{},newStudents:rg.rows.filter(r=>r.status==='Ready')};
var T=O.buildRunSheet(c);console.log('tasks',T.length,'P1',T.filter(t=>t.pri===1).length,'P2',T.filter(t=>t.pri===2).length,'P3',T.filter(t=>t.pri===3).length);
T.slice(0,12).forEach(t=>console.log('  P'+t.pri,t.title));
console.log(O.handoverNote(c,T,'Call Rohan first thing').split('\n').slice(0,6).join('\n'));
// next steps
var conf=S.filter(s=>O.warnStatus(s)==='Confirmed');console.log('confirmed next steps',conf.map(s=>O.nextStep(s,c.outcomes[s.roll],now).key).join(','));
console.log('after +72h',conf.map(s=>O.nextStep(s,c.outcomes[s.roll],now+72*H).key).join(','));
// templates / audiences
var ctx={students:S,mentors:st.mentors,now:now,tickets:st.tickets,newStudents:c.newStudents,clock:'18:45'};
O.audienceOptions().forEach(o=>{var a=O.audience(o.v,ctx);console.log('aud',o.v,a.length)});
var a=O.audience('batch:A',ctx)[0];var r=O.renderTemplate(O.TEMPLATES[1].body,a.ctx);console.log(r.text,'| missing',r.missing);
var a2=O.audience('colleges',ctx)[0];console.log(O.renderTemplate(O.TEMPLATES[7].body,a2.ctx).text);
// partner
var ps=O.partnerStats(O.COLLEGES[0],ctx);console.log(O.partnerNarrative(ps,O.avg(S.map(O.attPct))));
console.log(O.partnerEmail(ps,70,now).split('\n').slice(0,3).join(' / '));
// report
console.log(O.weeklyReport(c).split('\n').slice(0,5).join('\n'));
['Which batch has the lowest attendance?','which college has low attendance','who is at risk','tickets past sla','random question'].forEach(q=>console.log('Q',q,'=>',(O.answerQuestion(q,c)||'null').replace(/<[^>]+>/g,'').slice(0,110)));
console.log('triage',JSON.stringify(O.triage('Zoom link not working, class is live now')));
