(() => {
  const categories = ['전체', '가이드', '서식', '참고 자료', '기타'];
  const client = window.getJwbSupabase?.();
  const label = value => { const keys={'전체':'all','가이드':'guide','서식':'forms','참고 자료':'reference','기타':'other'}; return window.JWB_I18N?.t('resourcesCategories')?.[keys[value]] || value; };
  const fileUrl = resource => resource.file_url || client?.storage.from('resource-files').getPublicUrl(resource.file_path, { download: resource.file_name }).data?.publicUrl || '';

  document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('resources-list');
    const filters = document.getElementById('resource-filters');
    const search = document.getElementById('resource-search');
    const count = document.getElementById('resource-count');
    if (!client || !root) { if (root) root.textContent = '자료실을 불러오지 못했습니다.'; return; }
    const { data, error } = await client.from('resources').select('id,title,description,category,file_name,file_path,file_url,file_size,created_at').eq('is_published', true).order('created_at', { ascending: false });
    if (error) { root.textContent = '자료실을 불러오지 못했습니다. 잠시 후 다시 방문해 주세요.'; return; }
    const items = data || [];
    let active = '전체';
    const formatSize = bytes => !bytes ? '' : bytes < 1048576 ? `${Math.max(1,Math.round(bytes/1024))} KB` : `${(bytes/1048576).toFixed(1)} MB`;
    const draw = () => {
      const query = (search?.value || '').trim().toLocaleLowerCase();
      const shown = items.filter(item => (active === '전체' || item.category === active) && (!query || `${item.title} ${item.description} ${item.file_name}`.toLocaleLowerCase().includes(query)));
      count.textContent = `${shown.length}건`;
      if (!shown.length) { const empty=document.createElement('p'); empty.className='resources-empty'; empty.textContent=items.length ? '조건에 맞는 자료가 없습니다.' : '등록된 자료가 없습니다.'; root.replaceChildren(empty); return; }
      root.replaceChildren(...shown.map(item => {
        const article=document.createElement('article'); article.className='resource-card';
        const meta=document.createElement('div'); meta.className='resource-meta';
        const category=document.createElement('span'); category.className='resource-category'; category.textContent=item.category;
        const date=document.createElement('time'); date.dateTime=item.created_at; date.textContent=new Date(item.created_at).toLocaleDateString(document.documentElement.lang || 'ko',{year:'numeric',month:'2-digit',day:'2-digit'});
        meta.append(category,date);
        const body=document.createElement('div'); body.className='resource-copy';
        const title=document.createElement('h3'); title.textContent=item.title;
        const description=document.createElement('p'); description.textContent=item.description || '';
        const filename=document.createElement('small'); filename.textContent=[item.file_name,formatSize(item.file_size)].filter(Boolean).join(' · ');
        body.append(title,description,filename);
        const link=document.createElement('a'); link.className='resource-download'; link.href=fileUrl(item); link.target='_blank'; link.rel='noopener noreferrer'; link.setAttribute('download',item.file_name || ''); link.innerHTML=`<span aria-hidden="true">↓</span><span>${window.JWB_I18N?.t('resourcesDownload') || '다운로드'}</span>`;
        article.append(meta,body,link); return article;
      }));
    };
    const renderFilters=()=>filters.replaceChildren(...categories.map(category => { const button=document.createElement('button'); button.type='button'; button.className='resource-filter'; button.textContent=label(category); button.setAttribute('aria-pressed',String(category===active)); button.addEventListener('click',()=>{active=category;filters.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));draw();}); return button; }));
    search?.addEventListener('input',draw); renderFilters(); draw();
    window.addEventListener('jwb:languagechange',()=>{renderFilters();draw();});
  });
})();
