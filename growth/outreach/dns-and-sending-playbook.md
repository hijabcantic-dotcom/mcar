# Dealer outreach and domain authentication

The generator writes drafts locally. Use public business inboxes such as a showroom’s `sales@` or `info@` address, verify the contact page yourself, and keep the source, contact context and permitted basis in your restricted log. For a first contact, look for dealerships that expressly invite relevant vendor or partnership enquiries and use the channel they specify. Check that your provider allows that use. A published address alone is insufficient evidence of opt-in. Skip purchased lists, harvested inboxes, personal accounts and every `.invalid` example.

## Pick the right email service

| Service | Free setup path | Permitted use here |
| --- | --- | --- |
| Resend | Add a sending subdomain in **Domains** and copy its SPF, return-path MX and DKIM records. Start with the [domain setup guide](https://resend.com/docs/dashboard/domains/introduction) and check the [free plan](https://resend.com/pricing). | Use for expressly opted-in communications. Its [acceptable use policy](https://resend.com/legal/acceptable-use) prohibits unsolicited messages, including cold outreach. |
| Brevo | Under **Settings → Senders, Domains & IPs**, authenticate an owned sender domain using the records shown. Check your [free plan](https://www.brevo.com/pricing/) and the [authentication guide](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders). | Use marketing campaigns for verified opt-in contacts under its [anti-spam policy](https://help.brevo.com/hc/en-us/articles/209405205-What-is-the-anti-spam-policy-of-Brevo). |
| Zoho Mail | Check [free-plan availability](https://www.zoho.com/mail/help/adminconsole/subscription.html) for your region. Verify domain ownership, create a staffed inbox, then follow Zoho’s [domain configuration](https://www.zoho.com/mail/complete-guide-to-setup-zohomail.html) for MX, SPF and DKIM. | Use for genuine business correspondence under the [mail usage policy](https://www.zoho.com/mail/help/usage-policy.html), which excludes promotional and marketing messages. |

## DNS checklist

1. Inventory the existing mailbox and transactional streams. Verify a sending subdomain with the provider when supported. Preserve production mail routes and use a monitored Reply-To. Resend’s return-path MX belongs on the provider-specified host. Zoho’s incoming MX belongs on the hosted mail domain when deliberately migrating or adding a mailbox.
2. **SPF:** use one `v=spf1` record per envelope sender host. Add only the provider mechanisms for that host, merge authorizations if needed, and stay within the 10 DNS-lookup limit. Use the exact assigned names and values.
3. **DKIM:** add the TXT or CNAME records for the selectors shown by the provider. Allow DNS propagation and verify the actual signature domain aligns with the visible From domain.
4. **DMARC:** check the existing policy and inherited subdomain policy before making changes. For a new monitored domain start with `v=DMARC1; p=none` and optionally add `rua=mailto:` pointing to an existing controlled reports inbox. Once legitimate traffic consistently aligns, review whether to move to quarantine or reject. Preserve an already-enforced policy.
5. Send a test only to your own inboxes. In received headers check `spf=pass`, `dkim=pass` and `dmarc=pass`. Confirm Reply-To delivers and disable open and click tracking for this workflow.

```sh
dig +short TXT mechanichead.com
dig +short TXT _dmarc.mechanichead.com
dig +short MX mechanichead.com
# Query your assigned DKIM selector and envelope domain using real provider values.
```

## Cadence for eligible recipients

| When | Maximum planned pace |
| --- | --- |
| Days 1–2 | Test your own mailboxes and handle up to 5 personalized permitted messages per day. |
| Days 3–5 | Up to 10 per day once authentication and bounces look normal. |
| Week 2 onward | 15–20 personalized emails per Bangkok business day at most if the queue contains enough eligible recipients and replies can be handled promptly. |

Use a plain-text note with your real name, business identity, why the resource is relevant, one model quote link, the sandbox and a clear reply-to opt-out. Delete irrelevant template text. Stop for a complaint, unexplained authentication failure or a pattern of bounces. Remove hard bounces and honor objections immediately across the team. Keep only the minimum address and date required to avoid re-contact. Match the opt-out mechanism to provider policy if you send an opted-in campaign. No follow-up without an invitation or other documented permission.

For Thailand, verify applicable PDPA basis and notice requirements if the contact is identifiable. Section 32 covers objections to direct marketing. Also review the amended Computer Crime Act section 11 on sender identity and a simple way to refuse further messages. [PDPA text](https://mdes.go.th/law/detail/3577-Personal-Data-Protection-Act-B-E--2562--2019) · [MDES review of the Computer Crime Act](https://mdes.go.th/law/detail/10403-รายงานการประเมินผลสัมฤทธิ์ของพระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์-พ--ศ--๒๕๕๐)
