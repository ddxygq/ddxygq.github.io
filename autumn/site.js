'use strict';
(() => {
  const one = selector => document.querySelector(selector);
  const root = document.documentElement;
  const mode = one('#mode');
  function showMode() {
    const dark = root.dataset.mode === 'dark';
    mode.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
    mode.title = dark ? '切换浅色模式' : '切换深色模式';
    mode.setAttribute('aria-label', mode.title);
  }
  showMode();
  mode.onclick = () => {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('autumn-mode', root.dataset.mode); } catch {}
    showMode();
  };

  const toggle = one('#toggle');
  function menu(open) {
    one('#nav').classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '收起导航' : '展开导航');
    toggle.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  }
  toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', event => {
    if (!event.target.closest('#toggle, #nav')) menu(false);
  });
  const filters = one('.listing .topics');
  if (filters) {
    const links = [...filters.querySelectorAll('[data-tag]')];
    const rows = [...document.querySelectorAll('.listing .row')].map(row =>
      [row, JSON.parse(row.dataset.tags)]);
    function filterPosts() {
      const query = new URL(location.href).searchParams.get('tag');
      const current = links.find(link => link.dataset.tag === query) || links[0];
      for (const link of links) {
        link.classList.toggle('selected', link === current);
        link.setAttribute('aria-current', String(link === current));
      }
      const tag = current.dataset.tag;
      for (const [row, tags] of rows) row.hidden = !!tag && !tags.includes(tag);
    }
    for (const link of links) {
      const url = new URL(location.href);
      if (link.dataset.tag) url.searchParams.set('tag', link.dataset.tag);
      else url.searchParams.delete('tag');
      link.href = url;
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (link.href !== location.href) history.pushState(null, '', link.href);
        filterPosts();
      };
    }
    window.addEventListener('popstate', filterPosts);
    filterPosts();
  }

  const dialog = one('#searchbox');
  const input = dialog.querySelector('input');
  const status = dialog.querySelector('p');
  const results = dialog.querySelector('.results');
  let posts;
  function renderResults() {
    if (!posts) return;
    const query = input.value.trim().toLowerCase();
    const matches = query ? posts.filter(p => p.search.includes(query))
      .sort((a,b) => Number(b.title.toLowerCase().includes(query)) - Number(a.title.toLowerCase().includes(query))) : posts.slice(0,5);
    results.replaceChildren();
    status.textContent = query ? (matches.length ? '找到 ' + matches.length + ' 篇文章' : '没有找到相关文章，试试其他关键词。') : '最近发布';
    for (const post of matches) {
      const a = document.createElement('a');
      a.href = '/' + post.path;
      a.textContent = post.title;
      const hint = document.createElement('small');
      const pos = query ? post.text.toLowerCase().indexOf(query) : -1;
      hint.textContent = pos < 0 ? post.path.slice(0,10).replaceAll('/','-') :
        (pos > 18 ? '…' : '') + post.text.slice(Math.max(pos-18,0),pos+50) + '…';
      a.append(hint);
      results.append(a);
    }
    dialog.scrollTop = 0;
  }
  async function find() {
    menu(false);
    dialog.showModal();
    input.focus();
    input.select();
    if (!posts) {
      status.textContent = '正在读取文章…';
      try {
        const response = await fetch('/content.json');
        if (!response.ok) throw new Error();
        posts = (await response.json()).map(p => ({
          ...p, text: p.text || '',
          search: [p.title, ...p.tags.map(t=>t.name), ...p.categories.map(c=>c.name), p.text].join(' ').toLowerCase()
        }));
      } catch {
        status.textContent = '暂时无法读取文章，关闭后请重试。';
        return;
      }
    }
    renderResults();
  }
  one('#find').onclick = find;
  input.oninput = renderResults;
  input.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      results.querySelector('a')?.click();
    }
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      menu(false);
      if (dialog.open) {
        event.preventDefault();
        dialog.close();
      }
    }
    if (!dialog.open && !event.ctrlKey && !event.altKey && !event.metaKey && event.key === '/' &&
        !event.target.closest('input,textarea,[contenteditable]')) {
      event.preventDefault();
      find();
    }
  });

  for (const block of document.querySelectorAll('.prose figure.highlight, .prose > pre')) {
    const source = block.querySelector('.code pre,code') || block;
    const text = source.innerText;
    const language = document.createElement('span');
    language.className = 'lang';
    language.textContent = block.classList[1] || 'code';
    const button = document.createElement('button');
    button.className = 'copy';
    button.textContent = '复制';
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(source);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        button.textContent = '已选中，请手动复制';
      }
      setTimeout(() => button.textContent = '复制', 2000);
    };
    block.append(language,button);
  }
  const top = one('#top');
  function scrollState() { top.hidden = scrollY < 500; }
  window.addEventListener('scroll', scrollState, {passive:true});
  scrollState();
  top.onclick = () => scrollTo({top:0});
})();
