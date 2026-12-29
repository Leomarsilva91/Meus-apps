/* campos.js — vale para todos os apps:
   - nome e endereço aceitam texto comprido (nome completo cabe inteiro)
   - CPF, CNPJ, data, telefone e CEP: a pessoa digita só os números e os pontinhos, barras e traço entram sozinhos */
(function () {
  if (window.__CAMPOS) return; window.__CAMPOS = 1;
  function txt(el) {
    var lb = '';
    try { var l = el.closest('label') || (el.id && document.querySelector('label[for="' + el.id + '"]')); if (l) lb = (l.textContent || '').slice(0, 80); } catch (_) {}
    return ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.dataset ? (el.dataset.mdp || el.dataset.mdf || '') : '') + ' ' + lb).toLowerCase();
  }
  function tipo(el) {
    if (!el || el.tagName !== 'INPUT' || el.readOnly || el.disabled) return '';
    if (el.hasAttribute('data-sem-mascara')) return '';
    var t = (el.type || 'text').toLowerCase(); if (t !== 'text' && t !== 'tel' && t !== 'search') return '';
    if (/decimal/.test(el.inputMode || '')) return '';
    var s = txt(el);
    if (/https?:|link|chat\.|chave|e-?mail|loja|produto|busc|procur|pesquis/.test(s)) return '';
    if (t === 'search') return '';
    if (/valor|pre[cç]o|r\$|quantidade|qtd|placa|senha|e-?mail|c[oó]digo|pix/.test(s) && !/cpf|cnpj/.test(s)) return /nome|raz[aã]o|endere/.test(s) ? 'longo' : '';
    if (/cpf/.test(s) && /cnpj/.test(s)) return 'doc';
    if (/cnpj/.test(s)) return 'cnpj';
    if (/cpf/.test(s)) return 'cpf';
    if (/\bcep\b/.test(s)) return 'cep';
    if (/dd\/mm|\bdata\b|nascimento|vencimento/.test(s) && !/hora/.test(s)) return 'data';
    if (/telefone|celular|whats|\bfone\b/.test(s) || t === 'tel') return 'tel';
    if (/nome|raz[aã]o|endere[cç]o|sobrenome|representante|respons[aá]vel|advogad|s[oó]cio/.test(s) && !/apelido|nick|usu[aá]rio/.test(s)) return 'longo';
    return '';
  }
  var MAX = { cpf: 14, cnpj: 18, doc: 18, cep: 9, data: 10, tel: 15 };
  function fmt(k, v) {
    var d = String(v || '').replace(/\D/g, '');
    if (k === 'doc') k = d.length > 11 ? 'cnpj' : 'cpf';
    if (k === 'cpf') { d = d.slice(0, 11); return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2'); }
    if (k === 'cnpj') { d = d.slice(0, 14); return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2'); }
    if (k === 'cep') { d = d.slice(0, 8); return d.replace(/^(\d{5})(\d)/, '$1-$2'); }
    if (k === 'data') { d = d.slice(0, 8); return d.replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3'); }
    if (k === 'tel') { d = d.slice(0, 11); if (d.length <= 2) return d.length ? '(' + d : ''; if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2); if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6); return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7); }
    return v;
  }
  function prepara(el) {
    var k = tipo(el); if (!k) return '';
    if (k === 'longo') { if (el.maxLength > 0 && el.maxLength < 150) el.maxLength = 150; return k; }
    if (!el.getAttribute('inputmode')) el.setAttribute('inputmode', 'numeric');
    if (el.maxLength > 0 && el.maxLength < MAX[k]) el.maxLength = MAX[k];
    return k;
  }
  document.addEventListener('focusin', function (e) { prepara(e.target); }, true);
  /* roda antes do app ler o valor: o campo já chega formatado */
  document.addEventListener('input', function (e) {
    var el = e.target, k = prepara(el); if (!k || k === 'longo') return;
    if (e.inputType && /^delete/.test(e.inputType)) { var v0 = el.value; if (/[^\d]$/.test(v0)) el.value = v0.replace(/[^\d]+$/, ''); return; }
    var nv = fmt(k, el.value); if (nv !== el.value) { el.value = nv; try { el.setSelectionRange(nv.length, nv.length); } catch (_) {} }
  }, true);
  window.CAMPOS_FMT = fmt;
})();
