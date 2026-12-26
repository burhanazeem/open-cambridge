/* Articles 9 and 10. Document checklist, not a permit, filing clock or approval. */
(() => {
  'use strict';
  const known = n=>Number.isFinite(n)&&n>=0;
  function panels(x) {
    const facts=[x.frontage,x.count,x.width,x.height,x.type,x.offset,x.days];
    const issues=[], verify=[];
    if (facts.some(n=>!known(n)) || !Number.isSafeInteger(x.count) || !Number.isInteger(x.days) || !x.frontage) {
      return ['Enter positive frontage, whole panel and day counts, and all dimensions.'];
    }
    const extra=Math.max(0,x.frontage-200)/500;
    const minimum=1+Math.floor(extra);
    if (x.count<minimum) issues.push('The frontage calls for at least '+minimum+' panel'+(minimum===1?'':'s')+'.');
    if (!Number.isInteger(extra)) verify.push('Confirm how the City treats the remaining fraction of 500 ft. Allow space for '+(minimum+1)+' panels pending review.');
    if (x.offset>20) issues.push('Move the farthest panel to within 20 ft of the street line.');
    if (Math.min(x.width,x.height)<18 || Math.max(x.width,x.height)<24) issues.push('Provide a panel at least 18 by 24 inches.');
    if (x.type<12) issues.push('Use at least 12-point lettering.');
    if (x.days<14) issues.push('Allow at least 14 days before the public hearing.');
    return [...issues,...verify,...(!issues.length&&!verify.length?['Entered dimensions and lead time meet these numerical tests.']:[])];
  }
  function occupancy(x) {
    const event=x.change;
    if (!event) return ['Choose the work or occupancy change.'];
    const messages=['The local rule calls for a certificate of occupancy. Confirm the classification and the state building code.'];
    if (event==='uncertain') return ['Check whether construction, occupancy, use classification or intensity changes. Without those facts the certificate trigger is unresolved.'];
    if (x.permit==='yes') messages.push('Apply with the building permit. Check lawful completion and permitted use for the ten-day issuance provision.');
    else if (x.permit==='no') messages.push('Apply before the event and obtain the certificate before the change of use.');
    else messages.push('Confirm whether a building permit is required to establish the application sequence.');
    messages.push('Check posting on the premises for at least ten days. Temporary certificates have separate terms, limited by project completion.');
    if (event==='nonconforming') {
      if (x.enlarge==='yes'||x.other==='yes') messages.push('Additional area, volume or another violation falls outside the §9.25 substitution conditions.');
      else if (x.enlarge==='no'&&x.other==='no'&&['same','allowed'].includes(x.substitute))
        messages.push('Ask the Superintendent about discretionary certification under §9.25. Also check Article 8 and recorded conditions.');
      else messages.push('Verify the same type or the by-right replacement test, unchanged volume and area, and no further violation.');
    }
    return messages;
  }
  function mount(host,p) {
    const sheet=document.createElement('details');
    sheet.className='cool-sheet';
    const input=(key,label,value='')=>'<label>'+label+'<input name="'+key+'" type="number" step="any" min="0" inputmode="decimal" value="'+value+'"></label>';
    const yesNo=[['','Unsure'],['yes','Yes'],['no','No']];
    const select=(key,title,options=yesNo)=>'<label>'+title+'<select name="'+key+'">'+
      options.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>';
    const pair=(a,b)=>'<div class="cool-pair">'+a+b+'</div>';
    const code='https://library.municode.com/ma/cambridge/codes/zoning_ordinance?nodeId=ZOOR_ART';
    const statute='https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section';
    const ref=(url,label)=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>';
    sheet.innerHTML='<summary>Occupancy, permits and notice</summary>'+
      select('topic','What are you checking?',[
        ['occupancy','Occupancy certificate'],['panels','Public hearing panels'],['special','Special permit record'],
        ['variance','Variance record'],['repeat','Prior denial']])+
      '<div data-topic="occupancy">'+select('change','What changed?',[
        ['','Choose one'],['work','Occupancy after new or structural work'],['class','Different use classification'],
        ['land','Land use character or intensity'],['nonconforming','Use of a nonconforming building or activity'],['uncertain','Other or unsure']])+
      select('permit','Building permit required?')+
      '<div data-sub>'+select('substitute','Substitution under §9.25',[
        ['','Uncertain'],['same','Substitute of the same type'],['allowed','By right in the most restricted residence district allowing the earlier type'],['other','Neither']])+
      select('enlarge','Any increase in area or volume?')+select('other','Any further violation?')+'</div>'+
      ref(code+'9.000PRAD','§§9.21–25 · pp. 180–181')+'</div>'+
      '<div data-topic="panels"><p>For variance and special permit hearings. Verify total street frontage. A mapped estimate uses just the longest street frontage. Enter the smallest dimensions and largest offset.</p>'+
      pair(input('frontage','Frontage (ft)',!p.corner&&p.frontage?Number(p.frontage.toFixed(1)):''),input('count','Panels'))+
      pair(input('width','Width (in)'),input('height','Height (in)'))+
      pair(input('type','Smallest type (pt)'),input('offset','Street offset (ft)'))+
      input('days','Days posted before hearing')+
      '<p>Obtain the City panels, mark their locations on the plan, and keep them visible from the street, weather resistant and legible through filing of the decision. Confirm contents, case and hearing details. Replace damaged panels promptly and remove after filing.</p>'+
      ref(code+'10.000APVASPPE','§10.42.1 · pp. 188–189')+'</div>'+
      '<div data-topic="special"><p>Check the board with jurisdiction, public hearing, notice and recorded decision. Planning Board authorization may include certain BZA elements. Verify design, traffic, hazards, neighbor impacts and retail delivery conditions. The decision may require greater setbacks, screening or operating limits.</p>'+
      '<p>Compare local §10.46’s two-year provision with state §9, appeal exclusions, good cause, commencement and any extensions. Amendment protection under §6 is a separate question. Check incentive provisions in §10.48 and the 25,000 ft² green-building cross-reference in §10.49.</p>'+
      ref(statute+'9','State §9')+'</div>'+
      '<div data-topic="variance"><p>Obtain the hearing record, findings, grant, filing and exercise dates. Reconcile the local hardship and one-year language with the July 2026 state practical-difficulty standard and two-year exercise provision. Verify necessary entitlement work, appeals, written extension requests and actual approvals. Confirm which rules apply to this grant.</p>'+
      ref(statute+'10','State §10')+'</div>'+
      '<div data-topic="repeat"><p>For a final denial within two years, verify material changes recorded by the board, the applicable vote, Planning Board consent and notice to interested parties. Confirm the board size and any withdrawal or later decision.</p>'+
      ref(statute+'16','State §16')+'</div>'+
      '<div class="cool-result" aria-live="polite"></div><p>'+ref(code+'10.000APVASPPE','Article 10')+' · Verify state law and any extensions directly. No deadline or approval is calculated.</p>';
    host.appendChild(sheet);
    const update=()=>{
      const x=Object.fromEntries(Array.from(sheet.querySelectorAll('[name]'),el=>[el.name,el.type==='number'?el.valueAsNumber:el.value]));
      for(const group of sheet.querySelectorAll('[data-topic]'))group.hidden=x.topic!==group.dataset.topic;
      sheet.querySelector('[data-sub]').hidden=x.change!=='nonconforming';
      const notes=x.topic==='panels'?panels(x):x.topic==='occupancy'?occupancy(x):[];
      const el=sheet.querySelector('.cool-result');
      el.hidden=!notes.length;
      el.replaceChildren(...notes.map(text=>{const p=document.createElement('p');p.textContent=text;return p}));
    };
    sheet.addEventListener('input',update);update();
  }
  if(typeof window!=='undefined') window.RecordReview={mount};
  if(typeof module!=='undefined') module.exports={panels,occupancy};
})();
