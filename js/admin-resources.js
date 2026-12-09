(() => {
  document.addEventListener('DOMContentLoaded', async () => {
    const client = window.getJwbSupabase?.();
    const form = document.getElementById('resource-admin-form');
    if (!client || !form) return;
    const byId = id => document.getElementById(id);
    const table = byId('resource-admin-table');
    const status = byId('resource-admin-status');
    const bucket = client.storage.from('resource-files');
    const formatSize = bytes => !bytes ? '—' : bytes < 1048576 ? `${Math.max(1,Math.round(bytes/1024))} KB` : `${(bytes/1048576).toFixed(1)} MB`;
    const escapeText = value => String(value || '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    let rows = [];
    async function load() {
      const { data, error } = await client.from('resources').select('*').order('created_at',{ascending:false});
      if (error) { table.innerHTML='<tr><td colspan="5" style="text-align:center">자료실 목록을 불러오지 못했습니다. supabase-setup.sql 적용 여부와 관리자 권한을 확인해 주세요.</td></tr>'; return; }
      rows=data||[];
      table.replaceChildren(...rows.map(item => {
        const tr=document.createElement('tr');
        tr.innerHTML=`<td>${escapeText(item.title)}<br><small>${escapeText(item.description)}</small></td><td>${escapeText(item.category)}</td><td>${escapeText(item.file_name)}<br><small>${formatSize(item.file_size)}</small></td><td>${item.is_published?'공개':'비공개'}</td><td><div class="admin-action-btns"><button type="button" class="btn-edit" data-edit="${item.id}">수정</button><button type="button" class="btn-delete" data-delete="${item.id}">삭제</button></div></td>`;
        return tr;
      }));
    }
    function reset() { form.reset(); byId('resource-admin-id').value=''; byId('resource-admin-old-path').value=''; byId('resource-admin-file').required=true; byId('resource-admin-file-status').textContent='새 자료를 등록할 파일을 선택해 주세요.'; byId('resource-admin-submit').textContent='자료 등록'; byId('resource-admin-cancel').hidden=true; status.textContent=''; }
    table.addEventListener('click', async event => {
      const edit=event.target.closest('[data-edit]');
      if (edit) {
        const item=rows.find(row=>String(row.id)===edit.dataset.edit); if(!item)return;
        byId('resource-admin-id').value=item.id; byId('resource-admin-old-path').value=item.file_path||''; byId('resource-admin-category').value=item.category||'가이드'; byId('resource-admin-title').value=item.title||''; byId('resource-admin-description').value=item.description||''; byId('resource-admin-published').checked=!!item.is_published; byId('resource-admin-file').required=false; byId('resource-admin-file-status').textContent=`현재 파일: ${item.file_name||'첨부 없음'} (새 파일을 선택하면 교체됩니다)`; byId('resource-admin-submit').textContent='수정 저장'; byId('resource-admin-cancel').hidden=false; form.scrollIntoView({behavior:'smooth',block:'start'}); return;
      }
      const remove=event.target.closest('[data-delete]');
      if (remove && window.confirm('이 자료와 첨부 파일을 삭제할까요?')) {
        const item=rows.find(row=>String(row.id)===remove.dataset.delete); const {error}=await client.from('resources').delete().eq('id',remove.dataset.delete);
        if(error){window.alert(`삭제하지 못했습니다. ${error.message}`);return;}
        if(item?.file_path) await bucket.remove([item.file_path]); await load();
      }
    });
    byId('resource-admin-cancel').addEventListener('click',reset);
    byId('resource-admin-file').addEventListener('change',event=>{const file=event.target.files?.[0];if(file&&file.size>20*1024*1024){window.alert('파일은 20MB 이하로 선택해 주세요.');event.target.value='';return;}byId('resource-admin-file-status').textContent=file?`${file.name} · ${formatSize(file.size)}`:'파일을 선택해 주세요.';});
    form.addEventListener('submit',async event=>{
      event.preventDefault(); status.textContent='저장 중…'; byId('resource-admin-submit').disabled=true;
      const id=byId('resource-admin-id').value; const oldPath=byId('resource-admin-old-path').value; const file=byId('resource-admin-file').files?.[0]; let path=oldPath; let uploadedPath='';
      try {
        if(file){ if(file.size>20*1024*1024) throw new Error('파일은 20MB 이하로 선택해 주세요.'); path=`${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`; const uploaded=await bucket.upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'}); if(uploaded.error) throw uploaded.error; uploadedPath=path; }
        const values={title:byId('resource-admin-title').value.trim(),description:byId('resource-admin-description').value.trim(),category:byId('resource-admin-category').value,file_name:file?.name||rows.find(row=>String(row.id)===id)?.file_name||'',file_path:path,file_url:'',file_size:file?.size??rows.find(row=>String(row.id)===id)?.file_size??0,is_published:byId('resource-admin-published').checked,updated_at:new Date().toISOString()};
        const result=id?await client.from('resources').update(values).eq('id',id):await client.from('resources').insert([values]);
        if(result.error) throw result.error;
        if(file&&oldPath&&oldPath!==path) await bucket.remove([oldPath]);
        status.textContent='자료를 저장했습니다.'; reset(); await load();
      } catch(error) { if(uploadedPath) await bucket.remove([uploadedPath]); status.textContent=`저장하지 못했습니다. ${error.message||''}`; }
      finally { byId('resource-admin-submit').disabled=false; }
    });
    await load();
  });
})();
