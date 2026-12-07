(() => {
 const cfg=JSON.parse(document.getElementById('panel-config').textContent);
 const key='ayeg-panel-'+cfg.key, $=s=>document.querySelector(s);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let rows=JSON.parse(localStorage.getItem(key)||'[]'), editId=null;
 const form=$('#recordForm'), modal=$('#recordModal');
 function save(){localStorage.setItem(key,JSON.stringify(rows));render()}
 function fieldHtml(f){const [type,...opts]=f[2].split(':');let control;
  if(type==='select')control=`<select name="${f[0]}" class="panel-field" ${f[3]?'required':''}><option value="">انتخاب کنید</option>${(opts[0]||'').split(',').map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select>`;
  else if(type==='textarea')control=`<textarea name="${f[0]}" ${f[3]?'required':''}></textarea>`;
  else control=`<input class="panel-field" name="${f[0]}" type="${type}" ${f[3]?'required':''} ${type==='number'?'min="0"':''}>`;
  return `<div class="panel-form-field"><label>${esc(f[1])}</label>${control}</div>`;
 }
 function openForm(row){editId=row?.id??null;$('#modalTitle').textContent=editId?'ویرایش اطلاعات':'ثبت مورد جدید';$('#formFields').innerHTML=cfg.fields.map(fieldHtml).join('');
  if(row)Object.entries(row).forEach(([k,v])=>{const el=form.elements[k];if(el)el.value=v});modal.classList.add('open')}
 function render(){const q=$('#search').value.trim().toLowerCase();const filtered=rows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(q));
  $('#tableBody').innerHTML=filtered.length?filtered.map(r=>`<tr>${cfg.columns.map((c,i)=>`<td>${esc(r[cfg.fields[i][0]])}</td>`).join('')}<td><div class="panel-actions-cell"><button class="panel-btn panel-mini" data-edit="${r.id}" type="button">ویرایش</button><button class="panel-btn panel-mini danger" data-delete="${r.id}" type="button">حذف</button></div></td></tr>`).join(''):`<tr><td class="panel-empty" colspan="${cfg.columns.length+1}">هنوز اطلاعاتی ثبت نشده است.</td></tr>`;
  const count=rows.length;const k0=$('#kpi0'),k1=$('#kpi1'),k2=$('#kpi2');
  if(k0)k0.textContent=count.toLocaleString('fa-IR');
  if(k1)k1.textContent=rows.filter(r=>String(r.status||'').includes('در حال')).length.toLocaleString('fa-IR');
  const sum=rows.reduce((a,r)=>a+(Number(r.amount||r.price||0)*Number(r.stock||1)),0);if(k2)k2.textContent=sum?sum.toLocaleString('fa-IR')+' تومان':'—';
  $('#recordCount').textContent=count.toLocaleString('fa-IR')+' مورد';
 }
 $('#addBtn').onclick=()=>openForm();$('#closeModal').onclick=()=>modal.classList.remove('open');$('#cancelBtn').onclick=()=>modal.classList.remove('open');
 $('#search').addEventListener('input',render);
 form.addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());const record={...data,id:editId||Date.now()};
  if(editId)rows=rows.map(r=>r.id===editId?record:r);else rows.unshift(record);save();modal.classList.remove('open');form.reset()});
 $('#tableBody').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');
  if(edit)openForm(rows.find(r=>r.id===Number(edit.dataset.edit)));
  if(del&&confirm('این مورد حذف شود؟')){rows=rows.filter(r=>r.id!==Number(del.dataset.delete));save()}
 });
 $('#exportBtn').onclick=()=>{const lines=[cfg.columns.join(','),...rows.map(r=>cfg.fields.map(f=>'"'+String(r[f[0]]??'').replaceAll('"','""')+'"').join(','))];
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=cfg.key+'.csv';a.click();URL.revokeObjectURL(url)};
 function setTheme(dark){document.body.classList.toggle('dark-theme',dark);localStorage.setItem('dashboard-theme',dark?'dark':'light')}
 
 if(localStorage.getItem('dashboard-theme')==='dark'){document.body.classList.add('dark-theme')}
 render();
})();