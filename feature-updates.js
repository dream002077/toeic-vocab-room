(() => {
  'use strict';

  if (window.__TOEIC_FEATURE_UPDATES_V1__) return;
  window.__TOEIC_FEATURE_UPDATES_V1__ = true;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const POSITIONS = [
    ['n', 'n 名詞'], ['v', 'v 動詞'], ['adj', 'adj 形容詞'], ['adv', 'adv 副詞'],
    ['prep', 'prep 介系詞'], ['conj', 'conj 連接詞'], ['pron', 'pron 代名詞'],
    ['interj', 'interj 感嘆詞'], ['aux', 'aux 助動詞'], ['det', 'det 限定詞'],
    ['phr', 'phr 片語'], ['other', '其他']
  ];

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function parseSense(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return null;
    const match = raw.match(/^(n|v|adj|adv|prep|conj|pron|interj|aux|det|phr|other)\.?\s*[:：]?\s*(.+)$/i);
    return match
      ? { pos: match[1].toLowerCase(), text: match[2].trim() }
      : { pos: '', text: raw };
  }

  function parseSenseLines(value) {
    return String(value || '').split(/\r?\n/).map(parseSense).filter(Boolean);
  }

  function posSelect(value = '') {
    const select = document.createElement('select');
    select.className = 'feature-pos-select';
    select.setAttribute('aria-label', '中文意思的詞性');
    select.required = true;
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = '選擇詞性';
    select.appendChild(blank);
    POSITIONS.forEach(([code, label]) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = label;
      select.appendChild(option);
    });
    select.value = value || '';
    return select;
  }

  function renderMeaningRows(entries) {
    const host = $('#featureMeaningRows');
    if (!host) return;
    const values = entries.length ? entries : [{ pos: '', text: '' }];
    host.replaceChildren();
    values.forEach((entry, index) => {
      const row = document.createElement('div');
      row.className = 'feature-meaning-row';
      row.appendChild(posSelect(entry.pos));

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'feature-meaning-text';
      input.placeholder = '輸入這一個中文意思';
      input.value = entry.text || '';
      input.required = true;
      input.setAttribute('aria-label', `第 ${index + 1} 個中文意思`);
      row.appendChild(input);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'feature-meaning-remove';
      remove.textContent = '×';
      remove.title = '刪除這個中文意思';
      remove.setAttribute('aria-label', '刪除這個中文意思');
      remove.addEventListener('click', () => {
        row.remove();
        if (!host.children.length) renderMeaningRows([]);
      });
      row.appendChild(remove);
      host.appendChild(row);
    });
  }

  function ensureMeaningEditor() {
    const textarea = $('#wordMeanings');
    if (!textarea) return;
    const label = $('label[for="wordMeanings"]');
    if (label) label.textContent = '中文意思與詞性（每一個意思分開設定）';
    textarea.required = false;
    textarea.style.display = 'none';
    textarea.setAttribute('aria-hidden', 'true');

    if (!$('#featureMeaningEditor')) {
      const editor = document.createElement('div');
      editor.id = 'featureMeaningEditor';
      editor.innerHTML = `
        <p class="feature-meaning-hint">每個中文意思都要選擇詞性，例如：v 促成（交易、協議）、n 經紀人、n 券商、n 中間人。</p>
        <div id="featureMeaningRows" class="feature-meaning-rows"></div>
        <button type="button" id="featureAddMeaning" class="secondary-button">＋ 新增中文意思</button>
      `;
      textarea.insertAdjacentElement('afterend', editor);
      $('#featureAddMeaning', editor).addEventListener('click', () => {
        const entries = $$('.feature-meaning-row', editor).map(row => ({
          pos: $('.feature-pos-select', row).value,
          text: $('.feature-meaning-text', row).value.trim()
        })).filter(entry => entry.text);
        entries.push({ pos: '', text: '' });
        renderMeaningRows(entries);
        $('.feature-meaning-text', $('#featureMeaningRows'))?.focus();
      });
    }

    renderMeaningRows(parseSenseLines(textarea.value));
  }

  function serializeMeaningEditor() {
    const textarea = $('#wordMeanings');
    const rows = $$('.feature-meaning-row');
    if (!textarea || !rows.length) return;
    const values = rows.map(row => ({
      pos: $('.feature-pos-select', row).value,
      text: $('.feature-meaning-text', row).value.trim()
    })).filter(entry => entry.text);
    if (!values.length || values.some(entry => !entry.pos)) {
      window.alert('請為每個中文意思選擇詞性，並填寫中文意思。');
      return false;
    }
    // Keep the existing data format compatible: each line stores its POS prefix.
    textarea.value = values.map(entry => `${entry.pos} ${entry.text}`).join('\n');
    return true;
  }

  function addDeleteButtonsToTags() {
    const host = $('#tagManageList');
    if (!host) return;
    $$('.tiny-tag', host).forEach(tag => {
      if (tag.closest('.feature-tag-item')) return;
      const wrapper = document.createElement('span');
      wrapper.className = 'feature-tag-item';
      tag.replaceWith(wrapper);
      wrapper.appendChild(tag);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'feature-tag-remove';
      button.dataset.removeTag = tag.textContent.replace(/^#/, '').trim();
      button.textContent = '×';
      button.title = '刪除標籤';
      button.setAttribute('aria-label', `刪除標籤 ${button.dataset.removeTag}`);
      wrapper.appendChild(button);
    });
  }

  function removeTag(name) {
    const app = window.TOEIC_APP;
    if (!app || !name) return;
    if (!window.confirm(`刪除標籤「${name}」？單字不會被刪除，只會移除這個標籤。`)) return;
    const state = app.getState();
    state.tags = (state.tags || []).filter(tag => tag !== name);
    state.words = (state.words || []).map(word => ({
      ...word,
      tags: (word.tags || []).filter(tag => tag !== name)
    }));
    app.replaceWithMergedState(state);
  }

  function shuffle(items) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function renderCardMeanings() {
    const answer = $('#cardAnswer');
    const currentWord = ($('#cardWord')?.textContent || '').trim().toLocaleLowerCase();
    if (!answer || answer.classList.contains('hidden') || !currentWord) return;
    const app = window.TOEIC_APP;
    const state = app?.getState?.();
    const word = state?.words?.find(item => String(item.word || '').trim().toLocaleLowerCase() === currentWord);
    if (!word) return;
    const senses = shuffle((word.meanings || []).map(parseSense).filter(Boolean));
    answer.innerHTML = senses.map(sense => `
      <div class="feature-card-meaning">
        <span class="feature-card-pos ${sense.pos ? '' : 'is-missing'}">${escapeHtml(sense.pos || '未標示')}</span>
        <span class="feature-card-text">${escapeHtml(sense.text)}</span>
      </div>
    `).join('') || '<span class="muted">尚未填寫中文意思</span>';
  }

  function injectStyles() {
    if ($('#toeicFeatureUpdateStyles')) return;
    const style = document.createElement('style');
    style.id = 'toeicFeatureUpdateStyles';
    style.textContent = `
      .card-answer{font-size:24px!important;line-height:1.7!important;max-width:660px!important;width:100%;}
      .feature-card-meaning{display:flex;justify-content:center;align-items:flex-start;gap:12px;margin:11px auto;max-width:100%;}
      .feature-card-pos{flex:0 0 auto;min-width:38px;padding:4px 9px;border-radius:8px;background:#e8f0f8;color:#2d5e8b;font-size:14px;font-weight:800;line-height:1.5;text-align:center;}
      .feature-card-pos.is-missing{background:#f2f3f5;color:#8b96a3;font-size:11px;}
      .feature-card-text{font-size:24px;font-weight:600;line-height:1.75;color:#334f6c;text-align:left;}
      .pronunciation-button{min-height:44px;font-size:13px;}
      #featureMeaningEditor{margin:0 0 17px;}
      .feature-meaning-hint{font-size:11px;line-height:1.6;color:#7d8da0;margin:0 0 10px;}
      .feature-meaning-rows{display:flex;flex-direction:column;gap:8px;margin-bottom:10px;}
      .feature-meaning-row{display:grid;grid-template-columns:136px minmax(0,1fr) 34px;gap:8px;align-items:center;}
      .feature-meaning-row select,.feature-meaning-text{height:40px;min-width:0;width:100%;border:1px solid #e1e7ee;border-radius:9px;padding:0 10px;background:#fff;color:#38536f;font:inherit;font-size:12px;}
      .feature-meaning-remove{height:34px;width:34px;border:0;border-radius:8px;background:#fff1f0;color:#b44f48;font-size:20px;line-height:1;}
      .feature-meaning-remove:hover{background:#ffe2df;}
      .feature-manage-hint{font-size:10px;line-height:1.6;color:#94a2b0;margin:5px 0 12px;}
      .feature-tag-item{display:inline-flex;align-items:center;gap:4px;border:1px solid #e9eef3;background:#f8fafc;border-radius:18px;padding:2px 4px 2px 7px;margin:2px;}
      .feature-tag-item .tiny-tag{border:0;padding:3px 4px;background:transparent;}
      .feature-tag-remove{border:0;border-radius:50%;width:22px;height:22px;background:#edf1f5;color:#7a8998;font-size:15px;line-height:1;}
      .feature-tag-remove:hover{background:#ffe8e5;color:#ad4e47;}
      @media(max-width:480px){.card-answer{font-size:22px!important;}.feature-card-text{font-size:22px;}.feature-meaning-row{grid-template-columns:104px minmax(0,1fr) 32px;gap:6px;}.feature-meaning-row select,.feature-meaning-text{font-size:11px;padding:0 7px;}}
    `;
    document.head.appendChild(style);
  }

  function initialize() {
    injectStyles();
    ensureMeaningEditor();
    addDeleteButtonsToTags();

    const importGuide = $('.import-guide p');
    if (importGuide) {
      importGuide.textContent = 'CSV 第一欄為英文、第二欄為中文意思。請在每一個意思前加詞性代碼（n、v、adj、adv 等），例如「v 促成（交易、協議）；n 經紀人；n 券商；n 中間人」。也可以在批次貼上時使用相同格式。舊資料仍可匯入，未標示詞性的意思可在編輯單字時補上。';
    }

    const pronunciationHint = $('.pronunciation-settings .field-hint');
    if (pronunciationHint) {
      pronunciationHint.textContent = '美式／英式按鈕會優先播放字典收錄的音訊檔；若該單字沒有對應音檔或無法播放，則改用瀏覽器／裝置語音朗讀。不同單字的口音音檔收錄可能不同。';
    }

    const categoryHost = $('#categoryManageList');
    if (categoryHost && !$('#featureCategoryHelp')) {
      const help = document.createElement('p');
      help.id = 'featureCategoryHelp';
      help.className = 'feature-manage-hint';
      help.textContent = '按分類右側的 × 可以刪除；該分類會從相關單字移除，但不會刪除單字本身。';
      categoryHost.insertAdjacentElement('afterend', help);
    }
    const tagHostForHelp = $('#tagManageList');
    if (tagHostForHelp && !$('#featureTagHelp')) {
      const help = document.createElement('p');
      help.id = 'featureTagHelp';
      help.className = 'feature-manage-hint';
      help.textContent = '按標籤右側的 × 可以刪除；該標籤會從相關單字移除，但不會刪除單字本身。';
      tagHostForHelp.insertAdjacentElement('afterend', help);
    }

    const form = $('#wordForm');
    if (form && !form.dataset.featurePosBound) {
      form.dataset.featurePosBound = 'true';
      form.addEventListener('submit', event => {
        if (!serializeMeaningEditor()) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
    }

    document.addEventListener('click', event => {
      if (event.target.closest('#addWordBtn, .edit-word')) {
        window.setTimeout(ensureMeaningEditor, 0);
      }
      const remove = event.target.closest('[data-remove-tag]');
      if (remove) {
        event.preventDefault();
        event.stopPropagation();
        removeTag(remove.dataset.removeTag);
      }
    }, true);

    $('#revealBtn')?.addEventListener('click', () => window.setTimeout(renderCardMeanings, 0));
    document.addEventListener('keydown', event => {
      if ((event.key === ' ' || event.key === 'Enter') && $('#flashcardArea') && !$('#flashcardArea').classList.contains('hidden')) {
        window.setTimeout(renderCardMeanings, 0);
      }
    });

    const us = $('#speakUsBtn');
    const uk = $('#speakUkBtn');
    if (us) { us.textContent = '▶ 🔊 美式音檔 US'; us.title = '優先播放字典提供的美式音檔；若無音檔則使用裝置語音朗讀。'; }
    if (uk) { uk.textContent = '▶ 🔊 英式音檔 UK'; uk.title = '優先播放字典提供的英式音檔；若無音檔則使用裝置語音朗讀。'; }

    const tagHost = $('#tagManageList');
    if (tagHost && 'MutationObserver' in window) {
      new MutationObserver(addDeleteButtonsToTags).observe(tagHost, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
