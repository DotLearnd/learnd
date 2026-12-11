// The LearnD catalogue: shared modules, and the 14 roles built from them.
// A module is written once and reused by every role that needs it, so a user can
// combine any roles, companies and subjects freely.

export type ModuleStatus = 'live' | 'soon';

export interface Module {
  id: string;
  name: string;
  short: string;
  blurb: string;
  status: ModuleStatus;
  /** Planned stage in which the module is built (1 = this stage). */
  stage: number;
}

export const MODULES: Module[] = [
  { id: 'dsa', name: 'Data structures and algorithms', short: 'DSA', status: 'live', stage: 1,
    blurb: 'Patterns, visual walkthroughs and a 400-problem path, from Big-O to dynamic programming.' },
  { id: 'dbms', name: 'Databases and SQL', short: 'DBMS', status: 'soon', stage: 2,
    blurb: 'Relational model, SQL from SELECT to window functions, normal forms, transactions and indexes.' },
  { id: 'os', name: 'Operating systems', short: 'OS', status: 'soon', stage: 2,
    blurb: 'Processes, threads, scheduling, synchronisation, deadlocks and memory.' },
  { id: 'cn', name: 'Computer networks', short: 'CN', status: 'soon', stage: 2,
    blurb: 'OSI and TCP/IP, HTTP, DNS, TLS and what happens when you type a URL.' },
  { id: 'oop', name: 'Object-oriented programming', short: 'OOP', status: 'soon', stage: 2,
    blurb: 'Classes, the four pillars, SOLID and common design patterns.' },
  { id: 'lld', name: 'Low-level design', short: 'LLD', status: 'soon', stage: 3,
    blurb: 'Turning requirements into classes: parking lot, elevator, splitwise and more.' },
  { id: 'hld', name: 'System design', short: 'HLD', status: 'soon', stage: 3,
    blurb: 'Scaling, caching, queues, databases at scale and classic design questions.' },
  { id: 'backend', name: 'Backend engineering', short: 'Backend', status: 'soon', stage: 3,
    blurb: 'APIs, auth, caching, concurrency, testing and production readiness.' },
  { id: 'frontend', name: 'Frontend engineering', short: 'Frontend', status: 'soon', stage: 3,
    blurb: 'JavaScript in depth, the browser, React, performance and accessibility.' },
  { id: 'mobile', name: 'Mobile development', short: 'Mobile', status: 'soon', stage: 4,
    blurb: 'Android and iOS fundamentals, app lifecycle and mobile architecture.' },
  { id: 'data-eng', name: 'Data engineering', short: 'Data eng', status: 'soon', stage: 4,
    blurb: 'Pipelines, warehouses, Spark, batch and streaming, data modelling.' },
  { id: 'analytics', name: 'Data analysis and statistics', short: 'Analytics', status: 'soon', stage: 4,
    blurb: 'Statistics, A/B tests, SQL for analysis, metrics and product sense.' },
  { id: 'ml', name: 'Machine learning and AI', short: 'ML / AI', status: 'soon', stage: 4,
    blurb: 'Classic ML, deep learning, LLMs, evaluation and ML system design.' },
  { id: 'devops', name: 'DevOps, cloud and SRE', short: 'DevOps', status: 'soon', stage: 4,
    blurb: 'Linux, containers, Kubernetes, CI/CD, cloud services and reliability.' },
  { id: 'security', name: 'Security', short: 'Security', status: 'soon', stage: 4,
    blurb: 'Web security, OWASP Top 10, cryptography basics, threat modelling.' },
  { id: 'testing', name: 'Testing and QA automation', short: 'QA', status: 'soon', stage: 4,
    blurb: 'Test design, automation frameworks, API and performance testing.' },
  { id: 'product', name: 'Product and technical PM', short: 'Product', status: 'soon', stage: 4,
    blurb: 'Product sense, prioritisation, metrics and working with engineering.' },
  { id: 'aptitude', name: 'Aptitude and reasoning', short: 'Aptitude', status: 'soon', stage: 2,
    blurb: 'Quant, logical reasoning and verbal sections of online assessments.' },
  { id: 'behavioural', name: 'Behavioural interviews', short: 'Behavioural', status: 'soon', stage: 5,
    blurb: 'STAR stories, leadership principles and common HR questions.' },
];

export interface Role {
  id: string;
  name: string;
  modules: string[];
}

export const ROLES: Role[] = [
  { id: 'sde', name: 'Software engineer (SDE)', modules: ['dsa', 'oop', 'dbms', 'os', 'cn', 'lld', 'hld', 'aptitude', 'behavioural'] },
  { id: 'backend', name: 'Backend engineer', modules: ['dsa', 'backend', 'dbms', 'os', 'cn', 'lld', 'hld', 'behavioural'] },
  { id: 'frontend', name: 'Frontend engineer', modules: ['dsa', 'frontend', 'cn', 'oop', 'behavioural'] },
  { id: 'fullstack', name: 'Full stack engineer', modules: ['dsa', 'frontend', 'backend', 'dbms', 'cn', 'hld', 'behavioural'] },
  { id: 'data-engineer', name: 'Data engineer', modules: ['dsa', 'dbms', 'data-eng', 'devops', 'hld', 'behavioural'] },
  { id: 'data-analyst', name: 'Data analyst', modules: ['dbms', 'analytics', 'aptitude', 'behavioural'] },
  { id: 'data-scientist', name: 'Data scientist', modules: ['dsa', 'dbms', 'analytics', 'ml', 'behavioural'] },
  { id: 'ml-engineer', name: 'ML / AI engineer', modules: ['dsa', 'ml', 'backend', 'hld', 'dbms', 'behavioural'] },
  { id: 'devops', name: 'DevOps / SRE', modules: ['devops', 'os', 'cn', 'hld', 'dsa', 'security', 'behavioural'] },
  { id: 'cloud', name: 'Cloud engineer', modules: ['devops', 'cn', 'os', 'security', 'hld', 'behavioural'] },
  { id: 'security', name: 'Security engineer', modules: ['security', 'cn', 'os', 'dsa', 'devops', 'behavioural'] },
  { id: 'mobile', name: 'Mobile developer', modules: ['dsa', 'mobile', 'oop', 'cn', 'lld', 'behavioural'] },
  { id: 'qa', name: 'QA / SDET', modules: ['testing', 'dsa', 'oop', 'dbms', 'cn', 'behavioural'] },
  { id: 'tpm', name: 'Technical product manager', modules: ['product', 'hld', 'analytics', 'dbms', 'behavioural'] },
];

export interface Company { id: string; name: string; group: 'big-tech' | 'product-india' | 'services' }

export const COMPANIES: Company[] = [
  ...['Amazon', 'Google', 'Microsoft', 'Meta', 'Apple', 'Adobe', 'Atlassian', 'Uber', 'Walmart', 'Salesforce', 'Oracle', 'Goldman Sachs']
    .map(n => ({ id: slug(n), name: n, group: 'big-tech' as const })),
  ...['Flipkart', 'Swiggy', 'Zomato', 'Razorpay', 'PhonePe', 'Paytm', 'CRED', 'Meesho', 'Zepto', 'Freshworks', 'Zoho', 'InMobi']
    .map(n => ({ id: slug(n), name: n, group: 'product-india' as const })),
  ...['TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini', 'HCLTech', 'Tech Mahindra']
    .map(n => ({ id: slug(n), name: n, group: 'services' as const })),
];

export const COMPANY_GROUPS: Record<Company['group'], string> = {
  'big-tech': 'Big tech',
  'product-india': 'Indian product companies',
  services: 'Service companies',
};

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function moduleById(id: string) {
  return MODULES.find(m => m.id === id);
}

/** The modules a user studies: union of their roles' modules plus any picked by hand, in catalogue order. */
export function modulesFor(roleIds: string[], extra: string[] = []): Module[] {
  const wanted = new Set(extra);
  for (const r of ROLES) if (roleIds.includes(r.id)) r.modules.forEach(m => wanted.add(m));
  if (wanted.size === 0) MODULES.forEach(m => wanted.add(m.id));
  return MODULES.filter(m => wanted.has(m.id));
}
