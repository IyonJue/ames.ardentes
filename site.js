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

  // ===== QUIZ ARBRE À 5 ÉTAGES =====
  var treeData = {
    start: {
      question: 'Quand tu arrives dans un groupe en crise, on te reproche souvent de :',
      options: [
        { label: 'Prendre trop vite le commandement.', next: 'commandement' },
        { label: 'Vouloir apaiser tout le monde avant d’agir.', next: 'apaiser' },
        { label: 'Observer longtemps sans parler.', next: 'observer' },
        { label: 'Questionner les règles et les décisions.', next: 'questionner' },
        { label: 'Bidouiller des solutions sans attendre l’accord de tous.', next: 'bidouiller' }
      ]
    },
    commandement: {
      question: 'On te confie une mission dangereuse. Ta priorité absolue, c’est :',
      options: [
        { label: 'Tenir la ligne, quoi qu’il en coûte.', next: 'elfe_chemin' },
        { label: 'Éviter les pertes dans ton équipe, même si la mission échoue.', next: 'fee_chemin' }
      ]
    },
    apaiser: {
      question: 'Quel genre de « réparation » te parle le plus ?',
      options: [
        { label: 'Panser des blessures physiques.', next: 'fee_chemin' },
        { label: 'Apaiser les traumatismes, les cauchemars, les regrets.', next: 'mage_chemin' }
      ]
    },
    observer: {
      question: 'Quand tu observes, tu le fais surtout pour :',
      options: [
        { label: 'Comprendre comment les choses fonctionnent concrètement.', next: 'humain_chemin' },
        { label: 'Chercher des signes, des motifs, des prophéties cachées.', next: 'mage_chemin' }
      ]
    },
    questionner: {
      question: 'Face à une injustice flagrante, tu te vois plutôt :',
      options: [
        { label: 'Organiser un mouvement sur le long terme.', next: 'gnome_chemin' },
        { label: 'Mettre un coup de pied dans la fourmilière maintenant.', next: 'elfe_chemin' }
      ]
    },
    bidouiller: {
      question: 'Tu as quelques heures et du matériel limité. Tu fabriques :',
      options: [
        { label: 'Un système pour mieux distribuer les ressources.', next: 'gnome_chemin' },
        { label: 'Un gadget qui simplifie la vie de tout le monde.', next: 'humain_chemin' }
      ]
    },
    elfe_chemin: {
      question: 'Qu’est-ce qui te fait le plus peur ?',
      options: [
        { label: 'Décevoir ceux qui comptent sur toi en première ligne.', next: 'elfe_fin' },
        { label: 'Être forcé·e de frapper des innocents.', next: 'fee_fin' }
      ]
    },
    fee_chemin: {
      question: 'Tu préfères soigner :',
      options: [
        { label: 'Les corps : fractures, brûlures, épuisement.', next: 'fee_fin' },
        { label: 'Les liens : trahisons, colères, pertes.', next: 'mage_fin' }
      ]
    },
    mage_chemin: {
      question: 'Si tu découvrais un énorme secret sur la Stare, tu :',
      options: [
        { label: 'Le gardes, le temps de tout comprendre.', next: 'mage_fin' },
        { label: 'Le partages avec un petit cercle de personnes clés.', next: 'gnome_fin' }
      ]
    },
    gnome_chemin: {
      question: 'On te donne les clés des réserves. Tu :',
      options: [
        { label: 'Optimises tout, même si certains râlent.', next: 'gnome_fin' },
        { label: 'Crées des marges cachées pour les plus fragiles.', next: 'fee_fin' }
      ]
    },
    humain_chemin: {
      question: 'Ce qui te fait le plus vibrer, c’est :',
      options: [
        { label: 'Imaginer et construire des choses qui n’existent pas encore.', next: 'humain_fin' },
        { label: 'Améliorer ce qui existe déjà pour le rendre plus juste.', next: 'gnome_fin' }
      ]
    },
    elfe_fin: {
      result: {
        peuple: 'ELFE',
        texte: 'Tu ressembles aux elfes de la Stare : tu tiens la ligne, tu protèges les autres en première ligne, et tu refuses d’obéir les yeux fermés quand quelque chose sonne faux.'
      }
    },
    fee_fin: {
      result: {
        peuple: 'FÉE',
        texte: 'Tu te rapproches des fées : tu sais que tout combat laisse des cicatrices, et tu consacres ton énergie à réparer, apaiser, recoudre ce qui peut encore l’être.'
      }
    },
    mage_fin: {
      result: {
        peuple: 'MAGE',
        texte: 'Tu partages beaucoup avec les mages : tu observes, tu gardes des secrets le temps de comprendre, et tu sais que les histoires du passé peuvent sauver l’avenir.'
      }
    },
    gnome_fin: {
      result: {
        peuple: 'GNOME',
        texte: 'Ton esprit ressemble à celui des gnomes : tu pèses chaque ressource, tu vois les conséquences à long terme et tu construis des plans qui tiennent debout.'
      }
    },
    humain_fin: {
      result: {
        peuple: 'HUMAIN',
        texte: 'Tu es proche des humains de la Stare : tu improvises, tu inventes, tu bidouilles des solutions et tu refuses qu’on t’enferme dans une seule façon de faire.'
      }
    }
  };

  function initTreeQuiz() {
    var qEl = document.getElementById('treeQuestion');
    var oEl = document.getElementById('treeOptions');
    var rEl = document.getElementById('treeResult');
    if (!qEl || !oEl || !rEl) return;

    function renderNode(key) {
      var node = treeData[key];
      if (!node) return;
      rEl.textContent = '';

      if (node.result) {
        qEl.textContent = 'Résultat :';
        oEl.innerHTML = '';
        var titre = document.createElement('strong');
        titre.textContent = node.result.peuple + ' · ';
        var span = document.createElement('span');
        span.textContent = node.result.texte;
        rEl.appendChild(titre);
        rEl.appendChild(span);

        var restart = document.createElement('button');
        restart.type = 'button';
        restart.textContent = 'Recommencer le test';
        restart.className = 'btn-ghost';
        restart.style.marginTop = '0.8rem';
        restart.addEventListener('click', function () { renderNode('start'); });
        oEl.appendChild(restart);
        return;
      }

      qEl.textContent = node.question;
      oEl.innerHTML = '';
      node.options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.addEventListener('click', function () { renderNode(opt.next); });
        oEl.appendChild(btn);
      });
    }

    renderNode('start');
  }
})();
