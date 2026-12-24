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
    initCharacterSearch();
  });

  // ===== RECHERCHE PERSONNAGES =====
  function initCharacterSearch() {
    var search = document.getElementById('persoSearch');
    var count = document.getElementById('persoCount');
    var cards = Array.prototype.slice.call(document.querySelectorAll('#personnages .flip-card'));
    if (!search || !cards.length) return;
    function normalize(text) {
      return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    search.addEventListener('input', function () {
      var query = normalize(search.value.trim());
      var visible = 0;
      cards.forEach(function (card) {
        var match = !query || normalize(card.textContent).indexOf(query) !== -1;
        card.style.display = match ? '' : 'none';
        if (match) visible += 1;
      });
      document.querySelectorAll('#personnages .personnages-grid').forEach(function (grid) {
        var anyVisible = Array.prototype.some.call(grid.querySelectorAll('.flip-card'), function (c) {
          return c.style.display !== 'none';
        });
        grid.style.display = anyVisible ? '' : 'none';
        var title = grid.previousElementSibling;
        if (title && title.classList.contains('personnages-section')) {
          title.style.display = anyVisible ? '' : 'none';
        }
      });
      if (count) {
        count.textContent = query
          ? visible + (visible > 1 ? ' personnages trouvés' : ' personnage trouvé')
          : '';
      }
    });
  }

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
  "elfe_vitesse": {
    "nom": "Elfe de Vitesse",
    "vocation": "Forces armées de la Stare",
    "texte": "Rapide, précis·e et loyal·e, tu tiens la ligne en première ligne. Tu refuses pourtant d’obéir les yeux fermés quand quelque chose sonne faux.",
    "forces": "Vitesse, courage, sens du devoir",
    "vigilance": "Ne pas porter toutes les batailles tout·e seul·e",
    "personnage": "Cydia",
    "lieu": "le village elfique",
    "lieuHref": "univers.html#village-elfique"
  },
  "elfe_force": {
    "nom": "Elfe de Force",
    "vocation": "La résistance incarnée",
    "texte": "On te surnomme peut-être « gnome » avec mépris, mais tu es parmi les créatures les plus résistantes de la Stare. Tu avances en portant les autres, au propre comme au figuré, et tu sais quand il faut dormir pour repartir plus fort·e.",
    "forces": "Force, endurance, solidarité",
    "vigilance": "Ne pas tout encaisser en silence",
    "personnage": "Les Elfes de Force",
    "lieu": "les Elfes de Force",
    "lieuHref": "univers.html#elfes-vitesse-force"
  },
  "fee": {
    "nom": "Fée",
    "vocation": "Guérisseuses et guérisseurs de la Stare",
    "texte": "Tu sais que tout combat laisse des cicatrices. Ton énergie va à réparer, apaiser et recoudre ce qui peut encore l’être, avec une douceur qui n’a rien de fragile.",
    "forces": "Compassion, patience, présence rassurante",
    "vigilance": "Penser aussi à te soigner toi-même",
    "personnage": "Les fées du Land",
    "lieu": "le Land des Fées",
    "lieuHref": "univers.html#land-fees"
  },
  "mage": {
    "nom": "Mage",
    "vocation": "Religieux et gardiens des dons",
    "texte": "Tu observes avant de juger, tu gardes les secrets le temps de comprendre, et tu sais que les souvenirs et les histoires peuvent sauver l’avenir.",
    "forces": "Sagesse, écoute, mémoire, calme",
    "vigilance": "Ne pas rester spectateur·rice trop longtemps",
    "personnage": "Abjen",
    "lieu": "la vallée des mages",
    "lieuHref": "univers.html#vallee-mages"
  },
  "gobelin": {
    "nom": "Gobelin",
    "vocation": "Distribution des ressources",
    "texte": "Tu pèses chaque ressource, tu vois les conséquences à long terme et tu construis des plans qui tiennent debout. Sans toi, rien n’arriverait à temps, ni au bon endroit.",
    "forces": "Organisation, prévoyance, sens du collectif",
    "vigilance": "Laisser une place à l’imprévu et au plaisir",
    "personnage": "Les gobelins de la gare",
    "lieu": "la gare de ravitaillement des Gobelins",
    "lieuHref": "univers.html#gare-gobelins"
  },
  "humain": {
    "nom": "Humain",
    "vocation": "Inventeurs de la Stare",
    "texte": "Tu improvises, tu inventes, tu bidouilles des solutions là où les autres voient des impasses. Aucun don ? Aucun problème : tu fabriques l’outil qu’il te faut.",
    "forces": "Créativité, débrouillardise, curiosité",
    "vigilance": "Terminer un projet avant d’en commencer trois",
    "personnage": "Jussylia",
    "lieu": "le village des humains",
    "lieuHref": "univers.html#village-humains"
  },
  "sirene": {
    "nom": "Sirène",
    "vocation": "Peuple de l’Empire des Sirènes",
    "texte": "Mystérieuse et libre, tu appartiens à la mer et aux horizons que personne n’a encore franchis. On ne te connaît pas encore bien sur la Stare, et c’est exactement ce qui te rend fascinante.",
    "forces": "Liberté, intuition, charisme",
    "vigilance": "Ne pas disparaître dès qu’on s’attache à toi",
    "personnage": "L’Empire des Sirènes",
    "lieu": "l’Empire des Sirènes",
    "lieuHref": "univers.html#empire-sirenes"
  },
  "lutin": {
    "nom": "Lutin",
    "vocation": "Artistes de la Stare",
    "texte": "Tu transformes les rues en scènes et les journées grises en spectacles. Ton humour et ta légèreté sont une vraie force : tu sais rendre le sourire à un village entier.",
    "forces": "Humour, créativité, joie contagieuse",
    "vigilance": "Dire aussi les choses sérieuses quand il le faut",
    "personnage": "Les lutins artistes",
    "lieu": "la Forêt des Lutins",
    "lieuHref": "univers.html#foret-lutins"
  },
  "troll": {
    "nom": "Troll",
    "vocation": "Gardiens du Massif",
    "texte": "Imposant·e, patient·e et bien plus malin·e qu’on ne le croit, tu gardes tes montagnes et tes passages. On te sous-estime souvent, à tort.",
    "forces": "Patience, force tranquille, sens du territoire",
    "vigilance": "Sortir parfois de ta grotte",
    "personnage": "Les trolls du Massif",
    "lieu": "le Massif des Trolls",
    "lieuHref": "univers.html#massif-trolls"
  },
  "metamorphe": {
    "nom": "Métamorphe",
    "vocation": "Créature de légende",
    "texte": "Insaisissable, tu t’adaptes à toutes les situations et à tous les visages. Officiellement, tu n’existes pas. Officieusement, tout le monde se demande si tu n’es pas déjà là.",
    "forces": "Adaptation, discrétion, intelligence sociale",
    "vigilance": "Ne pas te perdre dans tes propres rôles",
    "personnage": "Les métamorphes légendaires",
    "lieu": "les métamorphes",
    "lieuHref": "univers.html#metamorphes"
  },
  "titan": {
    "nom": "Titan",
    "vocation": "Présence légendaire",
    "texte": "Tu as la paix, et personne ne vient te chercher sur ta terre lointaine. Rare, immense et serein·e, tu observes la Stare de très loin, avec le recul des légendes.",
    "forces": "Sérénité, recul, présence",
    "vigilance": "Redescendre parfois parmi les autres",
    "personnage": "Les titans des récits anciens",
    "lieu": "la terre des Titans",
    "lieuHref": "univers.html#terre-titans"
  }
};

  var quizQuestions = [
  {
    "question": "Quand tu arrives dans un groupe en crise, on te reproche souvent de :",
    "options": [
      {
        "label": "Prendre trop vite le commandement.",
        "points": {
          "elfe_vitesse": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Porter tout le monde, au propre comme au figuré.",
        "points": {
          "elfe_force": 2,
          "fee": 1
        }
      },
      {
        "label": "Observer longtemps sans parler.",
        "points": {
          "mage": 2,
          "metamorphe": 1
        }
      },
      {
        "label": "Te poster à l’entrée et ne laisser passer personne.",
        "points": {
          "troll": 2,
          "gobelin": 1
        }
      },
      {
        "label": "Bidouiller une solution sans attendre l’accord de tous.",
        "points": {
          "humain": 2,
          "lutin": 1
        }
      },
      {
        "label": "Disparaître, puis réapparaître avec la solution.",
        "points": {
          "metamorphe": 2,
          "sirene": 1
        }
      }
    ]
  },
  {
    "question": "Une journée libre sur la Stare, tu la passes :",
    "options": [
      {
        "label": "À t’entraîner sous l’immense chêne.",
        "points": {
          "elfe_vitesse": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Dans le Land des Fées, au milieu des champignons géants.",
        "points": {
          "fee": 2,
          "lutin": 1
        }
      },
      {
        "label": "Dans la vallée des mages, entre méditation et point d’eau.",
        "points": {
          "mage": 2,
          "fee": 1
        }
      },
      {
        "label": "Très loin, là où personne ne vient te chercher.",
        "points": {
          "titan": 2,
          "mage": 1
        }
      },
      {
        "label": "Au marché des humains, à démonter des inventions.",
        "points": {
          "humain": 2,
          "gobelin": 1
        }
      },
      {
        "label": "Au bord de la mer, face à l’Empire des Sirènes.",
        "points": {
          "sirene": 2,
          "titan": 1
        }
      }
    ]
  },
  {
    "question": "On t’offre un objet de la Stare. Tu choisis :",
    "options": [
      {
        "label": "Un instrument pour donner des spectacles de rue.",
        "points": {
          "lutin": 2,
          "fee": 1
        }
      },
      {
        "label": "Un coquillage qui chante comme la mer.",
        "points": {
          "sirene": 2,
          "fee": 1
        }
      },
      {
        "label": "Un Tweet, le bâton qui écrit à distance.",
        "points": {
          "mage": 2,
          "humain": 1
        }
      },
      {
        "label": "Les clés des réserves de la Stare.",
        "points": {
          "gobelin": 2,
          "troll": 1
        }
      },
      {
        "label": "Des entendeurs pour tout entendre.",
        "points": {
          "humain": 2,
          "metamorphe": 1
        }
      },
      {
        "label": "Un masque qui change de visage.",
        "points": {
          "metamorphe": 2,
          "lutin": 1
        }
      }
    ]
  },
  {
    "question": "Un dragon approche du village. Ton premier réflexe :",
    "options": [
      {
        "label": "Bloquer le passage de tout ton corps.",
        "points": {
          "troll": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Porter les plus faibles à l’abri, un par un.",
        "points": {
          "elfe_force": 2,
          "fee": 1
        }
      },
      {
        "label": "Préparer de quoi soigner les blessés.",
        "points": {
          "fee": 2,
          "mage": 1
        }
      },
      {
        "label": "Chercher à calmer sa colère.",
        "points": {
          "mage": 2,
          "sirene": 1
        }
      },
      {
        "label": "Organiser l’évacuation et protéger les stocks.",
        "points": {
          "gobelin": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Distraire le dragon avec un spectacle improvisé.",
        "points": {
          "lutin": 2,
          "metamorphe": 1
        }
      }
    ]
  },
  {
    "question": "Si tu découvrais un énorme secret sur la Stare, tu :",
    "options": [
      {
        "label": "Le gardes en toi, comme un secret de plusieurs siècles.",
        "points": {
          "titan": 2,
          "mage": 1
        }
      },
      {
        "label": "Te demandes d’abord qui ce secret risque de blesser.",
        "points": {
          "fee": 2,
          "mage": 1
        }
      },
      {
        "label": "Le gardes comme un passage de montagne : personne ne passe sans ton accord.",
        "points": {
          "troll": 2,
          "mage": 1
        }
      },
      {
        "label": "Calcules ce que sa révélation changerait pour tous.",
        "points": {
          "gobelin": 2,
          "humain": 1
        }
      },
      {
        "label": "Trouves un moyen de le vérifier par toi-même.",
        "points": {
          "humain": 2,
          "elfe_vitesse": 1
        }
      },
      {
        "label": "Le transformes en chanson que tout le monde retiendra.",
        "points": {
          "lutin": 2,
          "sirene": 1
        }
      }
    ]
  },
  {
    "question": "Ce qui te fait le plus peur :",
    "options": [
      {
        "label": "Décevoir ceux qui comptent sur toi.",
        "points": {
          "elfe_vitesse": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Ne pas pouvoir réparer ce qui a été brisé.",
        "points": {
          "fee": 2,
          "mage": 1
        }
      },
      {
        "label": "Oublier, ou voir les autres oublier.",
        "points": {
          "titan": 2,
          "mage": 1
        }
      },
      {
        "label": "Que tout le système s’effondre faute d’organisation.",
        "points": {
          "gobelin": 2,
          "humain": 1
        }
      },
      {
        "label": "Qu’on abandonne les tiens pendant ton sommeil.",
        "points": {
          "elfe_force": 2,
          "fee": 1
        }
      },
      {
        "label": "Qu’on découvre qui tu es vraiment.",
        "points": {
          "metamorphe": 2,
          "sirene": 1
        }
      }
    ]
  },
  {
    "question": "Ta devise sur la Stare serait plutôt :",
    "options": [
      {
        "label": "« Soyez en paix », mais tiens la ligne.",
        "points": {
          "elfe_vitesse": 2,
          "mage": 1
        }
      },
      {
        "label": "« Tout ce qui peut être recousu doit l’être. »",
        "points": {
          "fee": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "« Rappelle-toi. »",
        "points": {
          "mage": 2,
          "titan": 1
        }
      },
      {
        "label": "« Chaque ressource à sa place, pour chacun. »",
        "points": {
          "gobelin": 2,
          "humain": 1
        }
      },
      {
        "label": "« Un rire vaut mille discours. »",
        "points": {
          "lutin": 2,
          "fee": 1
        }
      },
      {
        "label": "« La mer ne se laisse pas enfermer. »",
        "points": {
          "sirene": 2,
          "metamorphe": 1
        }
      }
    ]
  },
  {
    "question": "Ton habitat idéal sur la Stare :",
    "options": [
      {
        "label": "Un palais sous la mer, dans l’Empire des Sirènes.",
        "points": {
          "sirene": 2,
          "fee": 1
        }
      },
      {
        "label": "Une charrette confortable, pour dormir en voyageant.",
        "points": {
          "elfe_force": 2,
          "troll": 1
        }
      },
      {
        "label": "Un champignon géant dans le Land des Fées.",
        "points": {
          "fee": 2,
          "lutin": 1
        }
      },
      {
        "label": "Une hutte dans la vallée des mages.",
        "points": {
          "mage": 2,
          "fee": 1
        }
      },
      {
        "label": "Un atelier plein d’outils au village des humains.",
        "points": {
          "humain": 2,
          "gobelin": 1
        }
      },
      {
        "label": "Une grotte dans le Massif des Trolls.",
        "points": {
          "troll": 2,
          "titan": 1
        }
      }
    ]
  },
  {
    "question": "Ton talent caché, ce serait plutôt :",
    "options": [
      {
        "label": "Courir des heures sans t’arrêter.",
        "points": {
          "elfe_vitesse": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Porter ce que personne d’autre ne peut porter.",
        "points": {
          "elfe_force": 2,
          "troll": 1
        }
      },
      {
        "label": "Guérir d’un simple toucher doré.",
        "points": {
          "fee": 2,
          "mage": 1
        }
      },
      {
        "label": "Te souvenir de chaque pierre de ta montagne.",
        "points": {
          "troll": 2,
          "mage": 1
        }
      },
      {
        "label": "Faire rire tout le monde, même les plus grincheux.",
        "points": {
          "lutin": 2,
          "humain": 1
        }
      },
      {
        "label": "Changer d’apparence à volonté.",
        "points": {
          "metamorphe": 2,
          "lutin": 1
        }
      }
    ]
  },
  {
    "question": "Une soirée réussie, pour toi, c’est :",
    "options": [
      {
        "label": "Un feu de joie et des feux d’artifice à la fête de la paix.",
        "points": {
          "humain": 2,
          "lutin": 1
        }
      },
      {
        "label": "Un spectacle de rue improvisé devant tout le village.",
        "points": {
          "lutin": 2,
          "fee": 1
        }
      },
      {
        "label": "Le silence des étoiles, très loin de tout.",
        "points": {
          "titan": 2,
          "mage": 1
        }
      },
      {
        "label": "Un repas partagé où rien ne manque à personne.",
        "points": {
          "gobelin": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Nager sous les étoiles, loin de tout.",
        "points": {
          "sirene": 2,
          "fee": 1
        }
      },
      {
        "label": "Dormir profondément, pendant que d’autres veillent.",
        "points": {
          "elfe_force": 2,
          "titan": 1
        }
      }
    ]
  },
  {
    "question": "Dans une grande quête, ton rôle serait :",
    "options": [
      {
        "label": "Éclaireur·euse rapide, toujours devant.",
        "points": {
          "elfe_vitesse": 2,
          "metamorphe": 1
        }
      },
      {
        "label": "Force tranquille qui ouvre les passages.",
        "points": {
          "troll": 2,
          "elfe_force": 1
        }
      },
      {
        "label": "Artiste qui garde le moral de la troupe.",
        "points": {
          "lutin": 2,
          "fee": 1
        }
      },
      {
        "label": "Guide qui connaît les légendes et les chemins.",
        "points": {
          "mage": 2,
          "titan": 1
        }
      },
      {
        "label": "Intendant·e : vivres, cartes et réserves.",
        "points": {
          "gobelin": 2,
          "humain": 1
        }
      },
      {
        "label": "Espion·ne que personne ne reconnaît jamais.",
        "points": {
          "metamorphe": 2,
          "sirene": 1
        }
      }
    ]
  },
  {
    "question": "Dernière épreuve : il ne reste qu’une poignée de bonblions pour tout le groupe. Tu :",
    "options": [
      {
        "label": "Les donnes aux plus jeunes, sans hésiter.",
        "points": {
          "elfe_vitesse": 2,
          "fee": 1
        }
      },
      {
        "label": "Les partages pour que personne ne soit triste.",
        "points": {
          "fee": 2,
          "lutin": 1
        }
      },
      {
        "label": "Le gardes précieusement, comme un trésor des anciens temps.",
        "points": {
          "titan": 2,
          "mage": 1
        }
      },
      {
        "label": "Les répartis au bonblion près, équitablement.",
        "points": {
          "gobelin": 2,
          "humain": 1
        }
      },
      {
        "label": "Inventes une recette pour en fabriquer d’autres.",
        "points": {
          "humain": 2,
          "lutin": 1
        }
      },
      {
        "label": "En gardes un pour l’offrir à la mer.",
        "points": {
          "sirene": 2,
          "mage": 1
        }
      }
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
      var s = {};
      Object.keys(quizPeuples).forEach(function (key) { s[key] = 0; });
      answers.forEach(function (points) {
        Object.keys(points).forEach(function (key) { s[key] += points[key]; });
      });
      return s;
    }

    function maxScore(key) {
      var total = 0;
      quizQuestions.forEach(function (item) {
        var best = 0;
        item.options.forEach(function (opt) {
          if (opt.points[key] && opt.points[key] > best) best = opt.points[key];
        });
        total += best;
      });
      return total;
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
          answers.push(opt.points);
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
      var percent = Math.round((s[ranking[0]] / maxScore(ranking[0])) * 100);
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
          '<strong>Deuxième affinité :</strong> ' + second.nom + ' · ' +
          '<strong>Troisième :</strong> ' + quizPeuples[ranking[2]].nom + '</p>' +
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
