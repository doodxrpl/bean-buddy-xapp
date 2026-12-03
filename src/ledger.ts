import { t } from './i18n';
// "My BEANs" straight from the public XRP Ledger: account_nfts for an address, keeping only BEAN NFTs
// (issuer rL3T6y…fxxCL, taxon 1), then matched to Beanville's public /town and /census feeds by NFTokenID.
// Read-only: no keys, no signing, no Beanville account.
export const BEAN_ISSUER = 'rL3T6yMYRJNY5G87QLGR49sgvWknfKxxCL';
export const BEAN_TAXON = 1;
const NODES = ['https://xrplcluster.com', 'https://s1.ripple.com:51234/', 'https://s2.ripple.com:51234/'];
export const isAddress = (a: string) => /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(a.trim());
export const shortAddr = (r?: string | null) => (r ? `${r.slice(0, 4)}…${r.slice(-4)}` : '');

async function rpc(node: string, params: any) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await fetch(node, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method: 'account_nfts', params: [params] }), signal: ctl.signal });
    const j = await r.json();
    return j.result;
  } finally { clearTimeout(t); }
}

export type OwnedNft = { id: string; uri?: string };
/** Returns every BEAN NFTokenID the address holds (follows the ledger's paging marker until there are no more). */
export async function fetchOwnedBeans(account: string): Promise<OwnedNft[]> {
  let lastErr = t('ledger.err');
  for (const node of NODES) {
    try {
      const out: OwnedNft[] = []; let marker: any;
      for (let page = 0; page < 500; page++) {
        const res = await rpc(node, { account, ledger_index: 'validated', limit: 400, ...(marker ? { marker } : {}) });
        if (res?.error === 'actNotFound') return [];
        if (res?.status !== 'success') throw new Error(res?.error_message || res?.error || 'ledger error');
        for (const n of res.account_nfts || []) if (n.Issuer === BEAN_ISSUER && n.NFTokenTaxon === BEAN_TAXON) out.push({ id: String(n.NFTokenID).toUpperCase(), uri: n.URI });
        marker = res.marker; if (!marker) break;
      }
      return out;
    } catch (e: any) { lastErr = e?.message || lastErr; }
  }
  throw new Error(lastErr);
}
