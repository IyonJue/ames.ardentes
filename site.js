// Âmes ardentes – interactions du site
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    initFlipCards();
    initScrollTargets();
    initTabs();
    initMonthlyCalendar();
    loadNextEvent();
    initTreeQuiz();
    initEncyclopedia();
  });

  // ===== ENCYCLOPÉDIE DE LA STARE =====
  function initEncyclopedia() {
    var search = document.getElementById('encySearch');
    var randomBtn = document.getElementById('encyRandom');
    var count = document.getElementById('encyCount');
    var entries = Array.prototype.slice.call(document.querySelectorAll('.ency-entry'));
    if (!entries.length) return;

    function normalize(text) {
      return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    if (search) {
      search.addEventListener('input', function () {
        var query = normalize(search.value.trim());
        var visible = 0;
        entries.forEach(function (entry) {
          var match = !query || normalize(entry.textContent).indexOf(query) !== -1;
          entry.classList.toggle('ency-hidden', !match);
          if (match) visible += 1;
        });
        document.querySelectorAll('.ency-grid').forEach(function (grid) {
          var anyVisible = grid.querySelector('.ency-entry:not(.ency-hidden)');
          grid.classList.toggle('ency-hidden', !anyVisible);
          var title = grid.previousElementSibling;
          if (title && title.classList.contains('ency-section')) {
            title.classList.toggle('ency-hidden', !anyVisible);
          }
        });
        if (count) {
          count.textContent = query
            ? visible + (visible > 1 ? ' entrées trouvées' : ' entrée trouvée')
            : '';
        }
      });
    }

    if (randomBtn) {
      randomBtn.addEventListener('click', function () {
        var visibleEntries = entries.filter(function (entry) {
          return !entry.classList.contains('ency-hidden');
        });
        if (!visibleEntries.length) return;
        var entry = visibleEntries[Math.floor(Math.random() * visibleEntries.length)];
        entries.forEach(function (e) { e.classList.remove('ency-flash'); });
        entry.classList.add('ency-flash');
        entry.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#' + entry.id);
        }
      });
    }
  }

  // ===== MENU MOBILE =====
  function initMobileMenu() {
    var menuToggle = document.getElementById('menuToggle');
    var mainNav = document.getElementById('mainNav') || document.querySelector('.nav nav');
    if (!menuToggle || !mainNav) return;

    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.addEventListener('click', function () {
      var isOpen = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    mainNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ===== CARTES PERSONNAGES =====
  function initFlipCards() {
    document.querySelectorAll('.flip-card').forEach(function (card) {
      card.addEventListener('click', function () {
        card.classList.toggle('flipped');
      });
    });
  }

  // ===== DÉFILEMENT DOUX (boutons data-target) =====
  function initScrollTargets() {
    document.querySelectorAll('[data-target]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var section = document.getElementById(btn.dataset.target);
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // ===== ONGLETS (univers) =====
  function initTabs() {
    document.querySelectorAll('.tabs').forEach(function (tabContainer) {
      var buttons = tabContainer.querySelectorAll('.tab-btn');
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.dataset.tab;
          if (!id) return;

          buttons.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');

          var section = tabContainer.closest('section');
          if (!section) return;
          section.querySelectorAll('.tab-panel').forEach(function (p) {
            p.classList.remove('active');
          });
          var panel = section.querySelector('#tab-' + id);
          if (panel) panel.classList.add('active');
        });
      });
    });
  }

  // ===== ÉVÉNEMENTS : lecture des données de l'agenda =====
  function parseEvents(doc) {
    var list = doc.getElementById('eventsData');
    if (!list) return [];
    return Array.from(list.querySelectorAll('.event-item')).map(function (li) {
      return {
        date: li.dataset.date || '',
        time: li.dataset.time || '',
        end: li.dataset.end || '',
        city: li.dataset.city || '',
        title: li.dataset.title ||
          (li.querySelector('strong') ? li.querySelector('strong').textContent.trim() : 'Événement'),
        description: li.dataset.description || ''
      };
    }).filter(function (ev) { return ev.date; });
  }

  function eventDate(ev) {
    return new Date(ev.date + 'T' + (ev.time || '00:00') + ':00');
  }

  function formatEventDate(ev) {
    var d = eventDate(ev);
    if (isNaN(d.getTime())) return ev.date;
    return d.toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  // ===== CALENDRIER MENSUEL AGENDA =====
  function initMonthlyCalendar() {
    var calendarEl = document.querySelector('.calendar');
    if (!calendarEl || !document.getElementById('eventsData')) return;

    var monthYearEl = document.getElementById('calendarMonthYear');
    var gridEl = calendarEl.querySelector('.calendar-grid');
    var prevBtn = document.getElementById('prevMonth');
    var nextBtn = document.getElementById('nextMonth');
    var eventDetail = document.getElementById('eventDetail');
    var eventTitle = document.getElementById('eventTitle');
    var eventMeta = document.getElementById('eventMeta');
    var eventDescription = document.getElementById('eventDescription');
    var eventGoogleLink = document.getElementById('eventGoogleLink');
    if (!monthYearEl || !gridEl) return;

    var events = parseEvents(document);

    // On ouvre le calendrier sur le mois du prochain événement à venir,
    // sinon sur le mois en cours.
    var now = new Date();
    var upcoming = events
      .filter(function (ev) { return eventDate(ev) >= new Date(now.getFullYear(), now.getMonth(), now.getDate()); })
      .sort(function (a, b) { return eventDate(a) - eventDate(b); });
    var current = upcoming.length ? eventDate(upcoming[0]) : now;
    current = new Date(current.getFullYear(), current.getMonth(), 1);

    function renderCalendar() {
      var year = current.getFullYear();
      var month = current.getMonth();
      var monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
      monthYearEl.textContent = monthNames[month] + ' ' + year;

      gridEl.querySelectorAll('.calendar-day').forEach(function (d) { d.remove(); });

      var startingWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Lundi = 0
      var daysInMonth = new Date(year, month + 1, 0).getDate();

      for (var i = 0; i < startingWeekday; i++) {
        var empty = document.createElement('div');
        empty.className = 'calendar-day';
        gridEl.appendChild(empty);
      }

      for (var day = 1; day <= daysInMonth; day++) {
        var cell = document.createElement('div');
        cell.className = 'calendar-day';

        var num = document.createElement('div');
        num.className = 'calendar-day-number';
        num.textContent = day;
        cell.appendChild(num);

        var dateStr = year + '-' + String(month + 1).padStart(2, '0') +
          '-' + String(day).padStart(2, '0');

        events
          .filter(function (ev) { return ev.date === dateStr; })
          .forEach(function (ev) {
            var chip = document.createElement('div');
            chip.className = 'calendar-event';
            chip.textContent = ev.title;
            chip.addEventListener('click', function () { showEvent(ev); });
            cell.appendChild(chip);
          });

        gridEl.appendChild(cell);
      }
    }

    function pad(n) { return String(n).padStart(2, '0'); }

    function googleDates(ev) {
      var start = eventDate(ev);
      if (!ev.time) {
        // Événement sur la journée entière
        var endDay = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
        var fmtDay = function (d) {
          return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
        };
        return fmtDay(start) + '/' + fmtDay(endDay);
      }
      var end = ev.end
        ? new Date(ev.date + 'T' + ev.end + ':00')
        : new Date(start.getTime() + 2 * 60 * 60 * 1000);
      var fmt = function (d) {
        return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
          'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
      };
      return fmt(start) + '/' + fmt(end);
    }

    function showEvent(ev) {
      if (!eventDetail) return;
      eventDetail.style.display = 'block';
      if (eventTitle) eventTitle.textContent = ev.title;
      if (eventMeta) {
        var parts = [formatEventDate(ev)];
        parts.push(ev.time ? 'à ' + ev.time.replace(':', 'h') : 'horaires à confirmer');
        if (ev.city) parts.push(ev.city);
        eventMeta.textContent = parts.join(' – ');
      }
      if (eventDescription) eventDescription.textContent = ev.description;
      if (eventGoogleLink) {
        var params = new URLSearchParams({
          action: 'TEMPLATE',
          text: ev.title,
          dates: googleDates(ev),
          details: ev.description,
          location: ev.city
        });
        eventGoogleLink.href =
          'https://calendar.google.com/calendar/render?' + params.toString();
      }
      eventDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if (prevBtn) {
      prevBtn.setAttribute('aria-label', 'Mois précédent');
      prevBtn.addEventListener('click', function () {
        current = new Date(current.getFullYear(), current.getMonth() - 1, 1);
        renderCalendar();
      });
    }
    if (nextBtn) {
      nextBtn.setAttribute('aria-label', 'Mois suivant');
      nextBtn.addEventListener('click', function () {
        current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
        renderCalendar();
      });
    }

    renderCalendar();
    if (upcoming.length) showEvent(upcoming[0]);
  }

  // ===== PROCHAIN ÉVÉNEMENT (page d'accueil) =====
  async function loadNextEvent() {
    var nextEventText = document.getElementById('nextEventText');
    if (!nextEventText) return;

    try {
      var res = await fetch('agenda.html');
      if (!res.ok) return; // on garde le texte déjà affiché
      var doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      var events = parseEvents(doc);
      var today = new Date();
      today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var upcoming = events
        .filter(function (ev) { return eventDate(ev) >= today; })
        .sort(function (a, b) { return eventDate(a) - eventDate(b); });

      if (!upcoming.length) {
        nextEventText.textContent = 'Aucun événement à venir n’est renseigné pour le moment.';
        return;
      }

      var ev = upcoming[0];
      var text = ev.title + ' – ' + formatEventDate(ev);
      if (ev.city) text += ' – ' + ev.city;
      text += ev.time ? ' à ' + ev.time.replace(':', 'h') : '. Horaires à confirmer.';
      nextEventText.textContent = text;
    } catch (e) {
      // En cas d'échec, le texte statique de la page reste affiché.
    }
  }

  // ===== QUIZ DE VOCATION =====
  var quizPeuples = {
    elfe: {
      nom: 'Elfe',
      vocation: 'Forces armées de la Stare',
      texte: 'Tu tiens la ligne et tu protèges les autres en première ligne. Loyal·e et déterminé·e, tu refuses pourtant d’obéir les yeux fermés quand quelque chose sonne faux.',
      forces: 'Courage, endurance, sens du devoir',
      vigilance: 'Ne pas porter toutes les batailles tout·e seul·e',
      personnage: 'Cydia',
      lieu: 'Le village elfique',
      lieuHref: 'univers.html#village-elfique'
    },
    fee: {
      nom: 'Fée',
      vocation: 'Guérisseuses et guérisseurs de la Stare',
      texte: 'Tu sais que tout combat laisse des cicatrices. Ton énergie va à réparer, apaiser et recoudre ce qui peut encore l’être, avec une douceur qui n’a rien de fragile.',
      forces: 'Compassion, patience, présence rassurante',
      vigilance: 'Penser aussi à te soigner toi-même',
      personnage: 'Les fées du Land',
      lieu: 'Le Land des Fées',
      lieuHref: 'univers.html#land-fees'
    },
    mage: {
      nom: 'Mage',
      vocation: 'Religieux et gardiens des dons',
      texte: 'Tu observes avant de juger, tu gardes les secrets le temps de comprendre, et tu sais que les souvenirs et les histoires peuvent sauver l’avenir.',
      forces: 'Sagesse, écoute, mémoire, calme',
      vigilance: 'Ne pas rester spectateur·rice trop longtemps',
      personnage: 'Abjen',
      lieu: 'La vallée des mages',
      lieuHref: 'univers.html#vallee-mages'
    },
    gobelin: {
      nom: 'Gobelin',
      vocation: 'Distribution des ressources',
      texte: 'Tu pèses chaque ressource, tu vois les conséquences à long terme et tu construis des plans qui tiennent debout. Sans toi, rien n’arriverait à temps, ni au bon endroit.',
      forces: 'Organisation, prévoyance, sens du collectif',
      vigilance: 'Laisser une place à l’imprévu et au plaisir',
      personnage: 'Les gobelins de la gare de ravitaillement',
      lieu: 'La gare de ravitaillement des Gobelins',
      lieuHref: 'univers.html#gare-gobelins'
    },
    humain: {
      nom: 'Humain',
      vocation: 'Inventeurs de la Stare',
      texte: 'Tu improvises, tu inventes, tu bidouilles des solutions là où les autres voient des impasses. Aucun don ? Aucun problème : tu fabriques l’outil qu’il te faut.',
      forces: 'Créativité, débrouillardise, curiosité',
      vigilance: 'Terminer un projet avant d’en commencer trois',
      personnage: 'Jussylia',
      lieu: 'Le village des humains',
      lieuHref: 'univers.html#village-humains'
    }
  };

  var quizQuestions = [
    {
      question: 'Quand tu arrives dans un groupe en crise, on te reproche souvent de :',
      options: [
        { label: 'Prendre trop vite le commandement.', peuple: 'elfe' },
        { label: 'Vouloir apaiser tout le monde avant d’agir.', peuple: 'fee' },
        { label: 'Observer longtemps sans parler.', peuple: 'mage' },
        { label: 'Vérifier ce qu’il reste comme ressources.', peuple: 'gobelin' },
        { label: 'Bidouiller une solution sans attendre l’accord de tous.', peuple: 'humain' }
      ]
    },
    {
      question: 'Une journée libre sur la Stare, tu la passes :',
      options: [
        { label: 'À t’entraîner sous l’immense chêne.', peuple: 'elfe' },
        { label: 'Dans le Land des Fées, au milieu des champignons géants.', peuple: 'fee' },
        { label: 'Dans la vallée des mages, entre méditation et point d’eau.', peuple: 'mage' },
        { label: 'À la gare de ravitaillement, à tout remettre en ordre.', peuple: 'gobelin' },
        { label: 'Au marché des humains, à démonter des inventions.', peuple: 'humain' }
      ]
    },
    {
      question: 'On t’offre un objet de la Stare. Tu choisis :',
      options: [
        { label: 'Un casque aux couleurs de ton unité.', peuple: 'elfe' },
        { label: 'Une pincée de poussière féerique dorée.', peuple: 'fee' },
        { label: 'Un Tweet, le bâton qui écrit à distance.', peuple: 'mage' },
        { label: 'Les clés des réserves de la Stare.', peuple: 'gobelin' },
        { label: 'Des entendeurs pour tout entendre.', peuple: 'humain' }
      ]
    },
    {
      question: 'Un dragon approche du village. Ton premier réflexe :',
      options: [
        { label: 'Te placer en première ligne pour le ralentir.', peuple: 'elfe' },
        { label: 'Préparer de quoi soigner les blessés.', peuple: 'fee' },
        { label: 'Chercher à calmer sa colère.', peuple: 'mage' },
        { label: 'Organiser l’évacuation et protéger les stocks.', peuple: 'gobelin' },
        { label: 'Construire en vitesse une machine pour aider.', peuple: 'humain' }
      ]
    },
    {
      question: 'Si tu découvrais un énorme secret sur la Stare, tu :',
      options: [
        { label: 'Le remontes à tes supérieurs, en exigeant des réponses.', peuple: 'elfe' },
        { label: 'Te demandes d’abord qui ce secret risque de blesser.', peuple: 'fee' },
        { label: 'Le gardes le temps de tout comprendre.', peuple: 'mage' },
        { label: 'Calcules ce que sa révélation changerait pour tous.', peuple: 'gobelin' },
        { label: 'Trouves un moyen de le vérifier par toi-même.', peuple: 'humain' }
      ]
    },
    {
      question: 'Ce qui te fait le plus peur :',
      options: [
        { label: 'Décevoir ceux qui comptent sur toi.', peuple: 'elfe' },
        { label: 'Ne pas pouvoir réparer ce qui a été brisé.', peuple: 'fee' },
        { label: 'Oublier, ou voir les autres oublier.', peuple: 'mage' },
        { label: 'Que tout le système s’effondre faute d’organisation.', peuple: 'gobelin' },
        { label: 'Qu’on t’interdise d’essayer, d’inventer, de tenter.', peuple: 'humain' }
      ]
    },
    {
      question: 'Ta devise sur la Stare serait plutôt :',
      options: [
        { label: '« Soyez en paix », mais tiens la ligne.', peuple: 'elfe' },
        { label: '« Tout ce qui peut être recousu doit l’être. »', peuple: 'fee' },
        { label: '« Rappelle-toi. »', peuple: 'mage' },
        { label: '« Chaque ressource à sa place, pour chacun. »', peuple: 'gobelin' },
        { label: '« Si ça n’existe pas, on le fabrique. »', peuple: 'humain' }
      ]
    },
    {
      question: 'Dernière épreuve : il ne reste qu’une poignée de bonblions pour tout le groupe. Tu :',
      options: [
        { label: 'Les donnes aux plus jeunes, sans hésiter.', peuple: 'elfe' },
        { label: 'Les partages pour que personne ne soit triste.', peuple: 'fee' },
        { label: 'Savoure le tien lentement, en gardant le souvenir du goût.', peuple: 'mage' },
        { label: 'Les répartis au bonblion près, équitablement.', peuple: 'gobelin' },
        { label: 'Inventes une recette pour en fabriquer d’autres.', peuple: 'humain' }
      ]
    }
  ];

  function initTreeQuiz() {
    var qEl = document.getElementById('treeQuestion');
    var oEl = document.getElementById('treeOptions');
    var rEl = document.getElementById('treeResult');
    var progressEl = document.getElementById('quizProgress');
    var barEl = document.getElementById('quizBar');
    if (!qEl || !oEl || !rEl) return;

    var answers = [];

    function scores() {
      var s = { elfe: 0, fee: 0, mage: 0, gobelin: 0, humain: 0 };
      answers.forEach(function (peuple) { s[peuple] += 1; });
      return s;
    }

    function renderQuestion() {
      var index = answers.length;
      var item = quizQuestions[index];
      rEl.innerHTML = '';
      if (progressEl) progressEl.textContent = 'Question ' + (index + 1) + ' sur ' + quizQuestions.length;
      if (barEl) barEl.style.width = Math.round((index / quizQuestions.length) * 100) + '%';
      qEl.textContent = item.question;
      oEl.innerHTML = '';
      item.options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.addEventListener('click', function () {
          answers.push(opt.peuple);
          if (answers.length >= quizQuestions.length) renderResult();
          else renderQuestion();
        });
        oEl.appendChild(btn);
      });
      if (index > 0) {
        var back = document.createElement('button');
        back.type = 'button';
        back.className = 'quiz-back';
        back.textContent = '← Question précédente';
        back.addEventListener('click', function () {
          answers.pop();
          renderQuestion();
        });
        oEl.appendChild(back);
      }
    }

    function renderResult() {
      var s = scores();
      var ranking = Object.keys(s).sort(function (a, b) { return s[b] - s[a]; });
      var winner = quizPeuples[ranking[0]];
      var second = quizPeuples[ranking[1]];
      var percent = Math.round((s[ranking[0]] / quizQuestions.length) * 100);
      if (progressEl) progressEl.textContent = 'Résultat';
      if (barEl) barEl.style.width = '100%';
      qEl.textContent = 'La Stare a tranché…';
      oEl.innerHTML = '';
      rEl.innerHTML =
        '<div class="quiz-result-card">' +
          '<p class="quiz-result-kicker">Ton peuple de vocation</p>' +
          '<p class="quiz-result-people">' + winner.nom + '</p>' +
          '<p class="quiz-result-vocation">' + winner.vocation + ' · affinité ' + percent + ' %</p>' +
          '<p>' + winner.texte + '</p>' +
          '<p><strong>Forces :</strong> ' + winner.forces + '<br>' +
          '<strong>Point de vigilance :</strong> ' + winner.vigilance + '<br>' +
          '<strong>Personnage proche de toi :</strong> ' + winner.personnage + '<br>' +
          '<strong>Deuxième affinité :</strong> ' + second.nom + '</p>' +
          '<p class="quiz-result-links">' +
            '<a href="' + winner.lieuHref + '">Découvrir ' + winner.lieu.toLowerCase() + '</a> · ' +
            '<a href="personnages.html">Rencontrer les personnages</a> · ' +
            '<a href="univers.html">Explorer l’encyclopédie</a>' +
          '</p>' +
        '</div>';

      var share = document.createElement('button');
      share.type = 'button';
      share.className = 'btn-primary';
      share.textContent = 'Partager mon résultat';
      share.addEventListener('click', function () {
        var text = 'Je suis ' + winner.nom + ' (' + winner.vocation + ') sur la Stare, l’univers d’Âmes ardentes d’Iyon Jue ! Et toi, de quel peuple fais-tu partie ?';
        var url = window.location.href.split('#')[0];
        if (navigator.share) {
          navigator.share({ title: 'Test de vocation – Âmes ardentes', text: text, url: url }).catch(function () {});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text + ' ' + url).then(function () {
            share.textContent = 'Résultat copié !';
          });
        }
      });
      oEl.appendChild(share);

      var restart = document.createElement('button');
      restart.type = 'button';
      restart.className = 'btn-ghost';
      restart.textContent = 'Recommencer le test';
      restart.addEventListener('click', function () {
        answers = [];
        renderQuestion();
      });
      oEl.appendChild(restart);
    }

    renderQuestion();
  }
})();
