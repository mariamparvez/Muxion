import {blogPosts} from './blog.js';
import {currentRoute, legacyDestination, routePath} from './router.js';

const site = 'https://www.muxion.in';
const contact = `For support or anything you cannot answer, use hello@muxion.in or ${site}/contact. Refer visitors to the relevant page for current prices, dates and availability.`;
const products = {
  Build: {
    greeting: 'Hi! I’m Faheen. What would you like to build?',
    suggestions: ['Can you help with a website?', 'What design services do you offer?', 'How do I discuss a project?'],
    info: `Muxion Build offers website design, UI/UX design, graphic design, ecommerce, apps and full-stack development with Mariam Parvez. Explore services at ${site}/build and graphic design work at ${site}/social-work. Help visitors find relevant services and direct them to the contact page to discuss their project.`
  },
  Academy: {
    greeting: 'Hi! I’m Faheen. Ask me about design courses, workshops or mentorship.',
    suggestions: ['What is UI/UX Design Mastery?', 'Are there live workshops?', 'Can I get portfolio feedback?'],
    info: `Muxion Academy teaches practical UI/UX design with Mariam Parvez. UI/UX Design Mastery covers design foundations, real problems and building a case study: ${site}/course/mastery. Live workshops offer guided practice: ${site}/workshops. One-to-one mentorship includes portfolio feedback and practical direction: ${site}/mentorship.`
  },
  Learn: {
    greeting: 'Hi! I’m Faheen. What subject or school board can I help you with?',
    suggestions: ['What subjects do you teach?', 'Do you support IGCSE?', 'How do I enquire about tuition?'],
    info: `Muxion Learn offers online Maths, Physics and Chemistry tuition. The published page lists A Levels, CBSE, IGCSE and State Board, with monthly tuition for grades 9–12. Visit ${site}/learn to see the subjects and tutors. Visitors can discuss their board, subjects and learning plan via the contact options there.`
  },
  Shared: {
    greeting: 'Hi! I’m Faheen. Are you looking for design services, design training or school tuition?',
    suggestions: ['Muxion Build', 'Muxion Academy', 'Muxion Learn'],
    info: `Help visitors find the right Muxion service. Build covers websites, apps and design services: ${site}/build. Academy covers UI/UX design courses, live workshops and mentorship: ${site}/academy. Learn covers Maths, Physics and Chemistry tuition: ${site}/learn. Ask which product they want when unclear.`
  }
};

const sectionProducts = {
  build: 'Build', about: 'Build', 'social-work': 'Build',
  academy: 'Academy', course: 'Academy', courses: 'Academy', workshop: 'Academy',
  workshops: 'Academy', mentorship: 'Academy', learner: 'Academy',
  learn: 'Learn', learning: 'Learn'
};

function currentProduct() {
  const legacy = legacyDestination(location.hash);
  const path = legacy ? routePath(new URL(legacy, location.origin).pathname) : currentRoute();
  if (path === '/') return 'Academy';
  const [, section, slug] = path.split('/');
  if (section === 'blog') return blogPosts.find(post => post.slug === slug)?.service ?? 'Shared';
  return Object.hasOwn(sectionProducts, section) ? sectionProducts[section] : 'Shared';
}

const placement = new CSSStyleSheet();
placement.replaceSync(`
  :host {
    --c: var(--brand-accent, var(--blue)) !important;
    --on: var(--bg) !important;
  }
  .right .launcher {
    color: #101827;
    width: 48px;
    height: 48px;
    right: calc(20px + env(safe-area-inset-right, 0px));
    bottom: calc(20px + env(safe-area-inset-bottom, 0px) + var(--testimonial-launcher-lift, 0px));
  }
  .right .launcher svg, .right .panel header { color: #101827; }
  .right .launcher svg { width: 29px; height: 29px; }
  .right .panel {
    right: calc(20px + env(safe-area-inset-right, 0px));
    bottom: calc(92px + env(safe-area-inset-bottom, 0px));
    max-height: calc(100dvh - 116px - env(safe-area-inset-bottom, 0px));
  }
  @media (max-width: 700px) {
    .right .launcher { width: 44px; height: 44px; }
    .right .launcher svg { width: 26px; height: 26px; }
  }
  @media (max-width: 480px) {
    .right .panel {
      inset: 0;
      max-height: none;
      padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
        env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
      box-sizing: border-box;
    }
  }
`);

const bots = new Map();
let activeProduct;
function syncChat() {
  if (!window.Faheen) return;
  const product = currentProduct();
  if (product === activeProduct) return;

  const previous = bots.get(activeProduct);
  previous?.close();
  previous?.host.remove();

  let bot = bots.get(product);
  if (bot) {
    document.body.append(bot.host);
  } else {
    const {greeting, suggestions, info} = products[product];
    const business = product === 'Shared' ? 'Muxion' : `Muxion ${product}`;
    bot = window.Faheen.mount(document.body, {
      name: `Faheen · ${business}`, business, greeting, suggestions,
      info: `${info}\n${contact}\nAnswer within this product scope. For another Muxion product, direct the visitor to its product page and chat.`,
      color: '#a4caff', voice: false, actions: false, position: 'right', launcher: 'faheen'
    });
    bot.host.shadowRoot.adoptedStyleSheets = [placement];
    bots.set(product, bot);
  }
  activeProduct = product;
  document.documentElement.dataset.muxionFaheen = '';
}

const widget = document.querySelector('#faheen-widget');
widget?.addEventListener('load', syncChat);
document.addEventListener('muxion:rendered', syncChat);
syncChat();
