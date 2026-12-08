// =========================================================
// KONFIGURATION: Hier deine Supabase-Daten eintragen
// =========================================================
const SUPABASE_URL = 'https://lgcpmpvyddtfiebsbgkh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_iFjFmv19n6DiDJ7hQNqlkg_ihmJJ552';

const FrittenHighscore = (() => {
    let currentGame = '';
    let topScore = 0;
    let topPlayer = '---';

    // 1. CSS im Swiss Design automatisch einfügen
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
      .hs-badge {
        display: inline-block;
        font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 0.75rem;
        font-weight: 900;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: #111111;
        background: #f4f4f4;
        border: 2px solid #111111;
        padding: 4px 10px;
        margin: 8px 0;
      }
      .hs-badge span {
        color: #cc1414;
      }
      .hs-overlay {
        position: fixed;
        inset: 0;
        background: rgba(17, 17, 17, 0.75);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
      }
      .hs-overlay.active {
        display: flex;
      }
      .hs-modal {
        background: #ffffff;
        border: 2px solid #111111;
        width: 100%;
        max-width: 340px;
        padding: 24px;
        font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, Arial, sans-serif;
        color: #111111;
        text-align: left;
      }
      .hs-modal-tag {
        display: inline-block;
        background: #cc1414;
        color: #ffffff;
        font-size: 0.7rem;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        padding: 3px 8px;
        margin-bottom: 10px;
      }
      .hs-modal h3 {
        margin: 0 0 6px 0;
        font-size: 1.4rem;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: -0.02em;
      }
      .hs-modal p {
        margin: 0 0 16px 0;
        font-size: 0.9rem;
        line-height: 1.4;
      }
      .hs-input {
        width: 100%;
        box-sizing: border-box;
        border: 2px solid #111111;
        border-radius: 0;
        padding: 10px 12px;
        font-size: 1rem;
        font-weight: 700;
        text-transform: uppercase;
        font-family: inherit;
        margin-bottom: 12px;
        outline: none;
      }
      .hs-input:focus {
        border-color: #cc1414;
      }
      .hs-actions {
        display: flex;
        gap: 8px;
      }
      .hs-btn-save {
        flex: 1;
        background: #cc1414;
        color: #ffffff;
        border: 2px solid #111111;
        border-radius: 0;
        padding: 10px;
        font-weight: 900;
        font-size: 0.85rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        cursor: pointer;
      }
      .hs-btn-save:hover {
        background: #111111;
      }
      .hs-btn-skip {
        background: #ffffff;
        color: #111111;
        border: 2px solid #111111;
        border-radius: 0;
        padding: 10px 14px;
        font-weight: 700;
        font-size: 0.85rem;
        text-transform: uppercase;
        cursor: pointer;
      }
    `;
        document.head.appendChild(style);
    }

    // 2. HTML für das Popup-Fenster erzeugen
    function injectModal() {
        const overlay = document.createElement('div');
        overlay.className = 'hs-overlay';
        overlay.id = 'hs-overlay';
        overlay.innerHTML = `
      <div class="hs-modal">
        <div class="hs-modal-tag">Neuer Rekord</div>
        <h3 id="hs-new-score">0 PUNKTE</h3>
        <p>Du hast den aktuellen Highscore geknackt. Trag deinen Namen ein:</p>
        <form id="hs-form">
          <input type="text" id="hs-name-input" class="hs-input" placeholder="DEIN NAME" maxlength="15" autocomplete="off" required />
          <div class="hs-actions">
            <button type="submit" class="hs-btn-save" id="hs-submit-btn">Speichern</button>
            <button type="button" class="hs-btn-skip" id="hs-skip-btn">Skip</button>
          </div>
        </form>
      </div>
    `;
        document.body.appendChild(overlay);

        document.getElementById('hs-skip-btn').addEventListener('click', () => {
            overlay.classList.remove('active');
        });

        document.getElementById('hs-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('hs-name-input');
            const btn = document.getElementById('hs-submit-btn');
            const rawName = input.value.trim().toUpperCase() || 'ANONYM';
            const pendingScore = Number(overlay.dataset.score || 0);

            btn.disabled = true;
            btn.textContent = '...';

            await saveHighscore(rawName, pendingScore);

            btn.disabled = false;
            btn.textContent = 'Speichern';
            overlay.classList.remove('active');
        });
    }

    // 3. Aktuellen Rekord von Supabase abrufen
    async function fetchTopScore() {
        try {
            const url = `${SUPABASE_URL}/rest/v1/highscores?spiel=eq.${encodeURIComponent(currentGame)}&select=name,punkte&order=punkte.desc&limit=1`;
            const res = await fetch(url, {
                headers: {
                    'apikey': SUPABASE_KEY
                }
            });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                topScore = data[0].punkte;
                topPlayer = data[0].name;
            }
            updateDisplay();
        } catch (err) {
            console.warn('Highscore konnte nicht geladen werden:', err);
        }
    }

    // 4. Neuen Highscore in Supabase speichern
    async function saveHighscore(name, punkte) {
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/highscores`, {
                method: 'POST',
                headers: {
                    'apikey': SUPABASE_KEY,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify({
                    spiel: currentGame,
                    name: name,
                    punkte: punkte
                })
            });

            if (res.ok) {
                topScore = punkte;
                topPlayer = name;
                updateDisplay();
            }
        } catch (err) {
            console.warn('Highscore konnte nicht gespeichert werden:', err);
        }
    }

    // 5. Dezente Anzeige auf der Seite aktualisieren
    function updateDisplay() {
        const el = document.getElementById('highscore-display');
        if (!el) return;
        if (topScore > 0) {
            el.innerHTML = `REKORD: <span>${topScore}</span> (${escapeHtml(topPlayer)})`;
        } else {
            el.innerHTML = `REKORD: <span>0</span> (NOCH OFFEN)`;
        }
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, (m) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[m]));
    }

    // Öffentliche Funktionen für deine Spiele
    return {
        init(gameSlug) {
            currentGame = gameSlug;
            injectStyles();
            injectModal();
            fetchTopScore();
        },
        checkScore(score) {
            // Nur wenn der globale Rekord wirklich geknackt wurde (score > topScore)
            if (score > 0 && score > topScore) {
                const overlay = document.getElementById('hs-overlay');
                const input = document.getElementById('hs-name-input');
                document.getElementById('hs-new-score').textContent = `${score} PUNKTE`;
                overlay.dataset.score = score;
                input.value = localStorage.getItem('sz_player_name') || '';
                overlay.classList.add('active');
                setTimeout(() => input.focus(), 50);

                input.addEventListener('input', () => {
                    localStorage.setItem('sz_player_name', input.value.toUpperCase());
                }, { once: true });
            }
        }
    };
})();