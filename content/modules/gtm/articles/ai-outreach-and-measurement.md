---
title: AI outreach, deliverability and measurement
summary: How to build personalised outreach with LLMs that people actually want to read, keep emails out of spam, follow consent and anti-spam rules, run A/B tests properly and attribute pipeline to the work.
level: advanced
minutes: 14
---
AI has made it trivially easy to send thousands of "personalised" emails. It has also made inboxes worse, and mailbox providers and laws have responded. A good GTM engineer uses AI to make outreach **more relevant to fewer, better-chosen people**, keeps it legal and deliverable, and measures what actually creates pipeline. Interviewers will test whether you understand these limits, not just the tools.

## Relevance beats volume

Outreach works when the reader thinks "this is about my situation". That comes from three things the earlier pipeline gives you:

1. **The right account**: it matches the ICP.
2. **The right person**: their role owns the problem.
3. **The right moment**: a real signal, such as hiring for a related role, a product sign-up or a recent launch.

AI helps with the last step: turning those facts into a short, specific message. It does not fix a bad list. Sending a beautifully written email to the wrong person is still spam.

## Writing with an LLM

A reliable pattern:

```python
PROMPT = """You write a first outreach email for {sender_company}.
Use ONLY the facts below. If a fact is missing, leave it out; never guess.

Facts:
- Person: {name}, {title} at {company}
- Signal: {signal}
- Relevant customer result: {proof_point}

Rules:
- 70 words or fewer, plain text, no links, no exclamation marks.
- One specific reason we're writing now, based on the signal.
- End with one low-effort question, not a meeting demand.
Return JSON: {{"subject": "...", "body": "..."}}"""

def draft_email(facts: dict) -> dict | None:
    raw = llm(PROMPT.format(**facts), temperature=0.4)
    email = parse_json(raw)
    if not email or not passes_checks(email, facts):
        return None              # send to a human or skip, never send a broken email
    return email

def passes_checks(email: dict, facts: dict) -> bool:
    body = email["body"]
    return (
        len(body.split()) <= 70
        and "http" not in body
        and facts["company"] in body       # it really mentions their company
        and not contains_banned_phrases(body)
    )
```

Good practice around it:

- **Ground in facts** you collected, and forbid guessing. Wrong "personal" details are worse than none.
- **Validate in code**: length, required facts, banned phrases, no unexpected links.
- **Human review** at first: reps approve drafts until you've measured quality on hundreds of samples.
- **Keep a library of what works** (subject lines, openings) and test changes deliberately.

## Deliverability

If emails land in spam, nothing else matters. Mailbox providers such as Gmail and Yahoo now require bulk senders to meet clear rules. The essentials:

- **Authentication**: set up SPF, DKIM and DMARC on the sending domain, so providers can verify mail really comes from you.
- **Separate sending domains or subdomains** for outreach, so problems don't hurt the main company domain.
- **Warm up** new mailboxes gradually rather than sending hundreds on day one.
- **Low volume per mailbox** per day, and spread over time.
- **Low complaint rates**: providers watch how many people mark you as spam, and a small percentage is enough to hurt delivery.
- **Easy unsubscribe**, honoured quickly, with one-click unsubscribe headers for bulk mail.
- **Verify addresses** before sending to keep bounce rates low.
- **Plain, short emails** with few or no links and images tend to deliver better.

## Consent and the law

Rules differ by country, and an interviewer will expect you to know they exist and to involve legal when needed:

- **United States (CAN-SPAM)**: commercial email must not be misleading, must include a physical address and a working opt-out, and opt-outs must be honoured promptly.
- **European Union and UK (GDPR, PECR)**: personal data needs a lawful basis; rules on unsolicited marketing to individuals are strict; people can ask what data you hold and have it deleted.
- **India (Digital Personal Data Protection Act)**: personal data processing generally needs consent or another legitimate use, with rights to access and erasure.
- **Canada (CASL)**: generally requires consent before commercial electronic messages.

Practical habits: keep a **suppression list** of anyone who opted out and check it before every send, record **where each contact's data came from**, collect only the data you need, and never scrape or send in ways a provider's terms forbid.

## Multi-step sequences

A sequence is a series of touches over time, such as an email, a follow-up three days later, a short final note a week after. Build sequences that **stop immediately** when someone replies, books a meeting, unsubscribes or bounces. Sending a "just bumping this" message to someone who already said no is the fastest way to complaints.

## Measuring what works

Open rates have become unreliable because many mail apps load images automatically, so focus on:

- **Positive reply rate**: replies showing interest, classified by a person or a carefully checked LLM.
- **Meetings booked** per 100 people contacted.
- **Pipeline created** and **revenue won** from those meetings.
- **Negative signals**: unsubscribes, spam complaints, bounces.

### A/B testing properly

1. Change **one thing** at a time (subject line, opening, call to action).
2. **Randomly assign** contacts to versions, from the same list and time window.
3. Decide the **success metric and sample size in advance**. Reply rates are low, so you often need several hundred contacts per version before a difference means anything.
4. Don't stop early because one version is ahead after a day.

## Attribution

Leaders will ask "how much pipeline did this create?". Common approaches:

- **First touch**: credit the first interaction.
- **Last touch**: credit the last interaction before the meeting or deal.
- **Multi-touch**: share credit across touches.
- **Holdout groups**: deliberately don't contact a random slice of target accounts and compare outcomes. This is the most honest measure of real impact, because it shows what would have happened anyway.

Be clear about which method you used; each tells a different story.

## Interview questions

1. **How would you use an LLM to personalise outreach safely?** Ground it in collected facts, forbid guessing, use structured output, validate in code, start with human review, and measure quality before scaling.
2. **Our outreach suddenly lands in spam. What do you check?** SPF, DKIM and DMARC, complaint and bounce rates, volume per mailbox, recent list changes, content with many links, and whether unsubscribes are honoured.
3. **What rules apply to cold email?** Depends on country: CAN-SPAM in the US, GDPR and PECR in the EU and UK, the DPDP Act in India, CASL in Canada; always honour opt-outs and keep a suppression list, and involve legal for specifics.
4. **How would you test two subject lines?** Random assignment from the same list, one change, pre-decided metric and sample size, and no stopping early.
5. **How would you prove outreach created pipeline rather than taking credit for deals that would have happened anyway?** A randomised holdout group of target accounts that isn't contacted, compared on meetings and pipeline.

## Further reading

- [Google email sender guidelines](https://support.google.com/a/answer/81126).
- [FTC CAN-SPAM compliance guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business).
- [UK ICO guide to electronic marketing](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/).
- [Trustworthy Online Controlled Experiments](https://experimentguide.com/), for A/B testing.
