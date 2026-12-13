import{k as t,j as n}from"./vendor-ph5XagXG.js";import{a as r}from"./mui-ML4F13kh.js";const o=`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MIHUB Client Portal User Guide</title>
  <style>
    :root { color-scheme: light; --ink: #13243a; --muted: #42566c; --paper: #f4f7fa; --line: #d5e0e9; --accent: #00665e; --light: #e6f4f0; }
    * { box-sizing: border-box; }
    html { scroll-padding-top: 1.5rem; }
    body { margin: 0; color: var(--ink); background: var(--paper); font: 1rem/1.65 system-ui, sans-serif; }
    a { color: var(--accent); text-underline-offset: .2em; }
    a:focus-visible, summary:focus-visible { outline: 3px solid #07897e; outline-offset: 4px; }
    .skip { position: absolute; top: .6rem; left: .6rem; transform: translateY(-200%); background: white; padding: .5rem; }
    .skip:focus { transform: translateY(0); }
    .wrap { width: min(100% - 3rem, 73rem); margin-inline: auto; }
    header { color: white; background: #102a40; }
    header .wrap { padding-block: 3.8rem 4.2rem; }
    .brand { color: #a8e6d8; font-weight: 750; letter-spacing: .16em; margin: 0 0 .65rem; }
    h1, h2, h3 { line-height: 1.2; text-wrap: balance; }
    h1 { font-size: clamp(2.35rem, 6vw, 4.4rem); letter-spacing: -.055em; margin: 0; }
    header p:not(.brand) { max-width: 45rem; color: #d5e2ed; font-size: 1.12rem; margin: 1.1rem 0 1.55rem; }
    .portal-link { display: inline-block; background: #b2ecd9; color: #12343b; padding: .65rem 1rem; border-radius: .35rem; font-weight: 700; }
    .layout { display: grid; grid-template-columns: 13rem minmax(0, 1fr); align-items: start; gap: clamp(2rem, 5vw, 5rem); padding-block: 2.8rem; }
    nav { position: sticky; top: 1.5rem; border-left: 2px solid var(--line); padding-left: 1rem; }
    nav h2 { font-size: .95rem; margin: 0 0 .6rem; }
    nav a { display: block; padding-block: .32rem; font-weight: 600; text-decoration: none; }
    nav a:hover { text-decoration: underline; }
    main { max-width: 51rem; min-width: 0; }
    main section + section { border-top: 1px solid var(--line); margin-top: 2.5rem; padding-top: 2.1rem; }
    h2 { font-size: clamp(1.6rem, 4vw, 2.3rem); letter-spacing: -.025em; margin: 0 0 .75rem; }
    h3 { font-size: 1.16rem; margin: 1.5rem 0 .4rem; }
    p { margin: .5rem 0 1rem; }
    ol, ul { padding-left: 1.45rem; }
    li { margin-bottom: .55rem; padding-left: .22rem; }
    li::marker { color: var(--accent); font-weight: 750; }
    .note { border-left: 3px solid var(--accent); background: var(--light); padding: .85rem 1rem; margin-block: 1.2rem; }
    .note > :last-child { margin-bottom: 0; }
    dl { margin: 1.1rem 0; }
    dt { font-weight: 750; margin-top: .8rem; }
    dd { margin: 0; color: var(--muted); }
    details { border-bottom: 1px solid var(--line); padding-block: .7rem; }
    summary { cursor: pointer; font-weight: 700; }
    details p { margin: .5rem 0 .2rem; }
    footer { border-top: 1px solid var(--line); padding-block: 1.2rem; color: var(--muted); }
    @media (max-width: 760px) {
      .wrap { width: calc(100% - 2rem); }
      header .wrap { padding-block: 2.4rem; }
      .layout { display: block; padding-block: 1.6rem 2.5rem; }
      nav { position: static; margin-bottom: 1.75rem; }
    }
    @media print {
      :root { --ink: #000; --muted: #222; --accent: #000; --paper: #fff; --light: #fff; }
      body { font-size: 10.5pt; }
      header { color: black; background: white; }
      header .wrap { padding-block: 0 .75rem; }
      header p:not(.brand), .brand { color: black; }
      h1 { font-size: 26pt; }
      h2 { font-size: 18pt; }
      nav, .skip, footer { display: none; }
      .wrap { width: auto; }
      .layout { display: block; padding: 0; }
      .portal-link { padding: 0; background: white; color: black; }
      h2, h3, dt, summary { break-after: avoid; }
      li, .note { break-inside: avoid; }
      details::details-content { display: block; content-visibility: visible; height: auto; }
      main section + section { margin-top: 1rem; padding-top: 1rem; }
    }
  </style>
</head>
<body id="top">
  <a class="skip" href="#guide">Skip to guide</a>
  <header>
    <div class="wrap">
      <p class="brand">MIHUB</p>
      <h1>Client Portal User Guide</h1>
      <p>Submit service and change requests, follow their progress, and share updates with Millensys Support.</p>
      <a class="portal-link" href="https://millensysonline.com/millensys/mihub/" target="_blank" rel="noopener noreferrer">Open the client portal</a>
    </div>
  </header>

  <div class="wrap layout">
    <nav aria-labelledby="contents">
      <h2 id="contents">In this guide</h2>
      <a href="#start">Sign in and explore</a>
      <a href="#choose">Choose a request type</a>
      <a href="#service">Create a service request</a>
      <a href="#change">Create a change request</a>
      <a href="#track">Track and reply</a>
      <a href="#help">Get help</a>
    </nav>

    <main id="guide">
      <section id="start" aria-labelledby="start-title">
        <h2 id="start-title">Sign in and explore</h2>
        <ol>
          <li>Open the <a href="https://millensysonline.com/millensys/mihub/login" target="_blank" rel="noopener noreferrer">MIHUB sign-in page</a>.</li>
          <li>Enter your username or email and your MIHUB password, then select <strong>Sign in</strong>. If you forgot your password, use <strong>Forgot password?</strong> on the same page.</li>
          <li>Use the portal menu to open the area you need. The clients, branches, and features you see depend on your account permissions.</li>
        </ol>
        <dl>
          <dt>Dashboard</dt>
          <dd>Review request counts and contract coverage. Change the reporting period, select a request count to open the filtered list, or export the support report when available.</dd>
          <dt>My Requests</dt>
          <dd>Find and open support requests. Search by ticket number or subject, filter by status, product, module, service, or creation date, and use <strong>Export filtered Excel</strong> when available.</dd>
          <dt>Change Requests</dt>
          <dd>Submit proposed software changes and follow their review and delivery status.</dd>
          <dt>Client profile, training, and UAT</dt>
          <dd>Depending on your permissions, review client and contract information, find training materials, or complete assigned user acceptance testing (UAT).</dd>
        </dl>
      </section>

      <section id="choose" aria-labelledby="choose-title">
        <h2 id="choose-title">Choose a request type</h2>
        <dl>
          <dt>Service Request</dt>
          <dd>Ask for an existing service, such as help configuring a workstation or setting up access through the approved process.</dd>
          <dt>Change Request</dt>
          <dd>Propose a new feature or an update to an existing one, such as adding a location filter to a report.</dd>
          <dt>Incident</dt>
          <dd>Report a service interruption or an unexpected error in a function that should already work. Select <strong>Incident</strong> as the request type in the support form.</dd>
        </dl>
      </section>

      <section id="service" aria-labelledby="service-title">
        <h2 id="service-title">Create a service request</h2>
        <ol>
          <li>From the Dashboard or <strong>My Requests</strong>, select <strong>Create request</strong>.</li>
          <li>Select the <strong>Affected client</strong>, then choose the <strong>Product</strong> and <strong>Service</strong>. Select a <strong>Module</strong> when required. The portal shows options available for the selected client.</li>
          <li>Set <strong>Request type</strong> to <strong>Service Request</strong> and choose a priority based on the business impact. If the form shows <strong>Caller</strong> or <strong>Agreed contract</strong>, select the appropriate option when needed.</li>
          <li>Enter a specific subject and describe what you need, who is affected, and any deadline. Select <strong>Select attachments</strong> to add relevant files. Remove patient details, passwords, and other sensitive information before uploading.</li>
          <li>Select <strong>Submit request</strong>. If the portal shows <strong>Approval required</strong>, enter the requested justification and select <strong>Submit for approval</strong>. The service-level agreement (SLA) clock starts after approval for requests that require it.</li>
          <li>Find your new request in <strong>My Requests</strong> and keep its ticket number for follow-up.</li>
        </ol>
        <div class="note">
          <strong>Example subject</strong>
          <p>Configure viewer access for two workstations in the outpatient office</p>
          <strong>Example description</strong>
          <p>Two approved staff members need viewer access on the outpatient workstations before Monday. Please confirm the setup and any details you need from our department.</p>
        </div>
        <p>If you choose <strong>Create with Mosaic</strong>, select the Product, Module, and Service first. Complete the request details, choose <strong>Review request</strong>, then select <strong>Submit request</strong>.</p>
      </section>

      <section id="change" aria-labelledby="change-title">
        <h2 id="change-title">Create a change request</h2>
        <p>Open <strong>Change Requests</strong> and select <strong>New Change Request</strong>. Use <strong>Next</strong> to move through the wizard.</p>
        <ol>
          <li><strong>Scope.</strong> Select the client. Choose the product, module, and service provided as applicable, and complete any other required fields shown for your account.</li>
          <li><strong>Business need.</strong> Choose <strong>New feature</strong> or <strong>Update an existing feature</strong>. Enter the request title, explain why the change is needed, describe what should change, and state the business impact.</li>
          <li><strong>Acceptance criteria.</strong> Describe how you will verify that the change works. List any required access or permissions and select the requested priority.</li>
          <li><strong>Review.</strong> Verify the scope and the details. Use <strong>Back</strong> to correct anything, then select <strong>Create Change Request</strong>. The portal opens the request details.</li>
        </ol>
        <div class="note">
          <strong>Example request</strong>
          <p>Add a facility filter to the monthly activity report so regional managers can review one facility at a time.</p>
          <strong>Example acceptance criteria</strong>
          <p>When a manager selects an authorized facility, the report and exported file show only results for that facility. Clearing the filter shows results for all facilities the manager can access.</p>
        </div>
        <p>Check the request’s status in <strong>Change Requests</strong>. If the detail page shows <strong>Open UAT</strong>, use it to find the assigned testing activity and follow its instructions.</p>
      </section>

      <section id="track" aria-labelledby="track-title">
        <h2 id="track-title">Track and reply to a request</h2>
        <ol>
          <li>Open <strong>My Requests</strong> or <strong>Change Requests</strong>. Search by the ticket or request number, or by subject.</li>
          <li>Select the request to open its details. Review its latest status, conversation, and any available SLA information.</li>
          <li>To send an update, enter it under <strong>Add a reply</strong> and select <strong>Send reply</strong>. Use <strong>Add attachment</strong> to provide a supporting file.</li>
          <li>When a ticket is closed, use the rating section if it appears to share feedback on the support you received.</li>
        </ol>
        <p>Use the existing request to provide additional details. Keeping the conversation in one place makes it easier for the support team to follow.</p>
      </section>

      <section id="help" aria-labelledby="help-title">
        <h2 id="help-title">Get help</h2>
        <details open>
          <summary>Why can’t I see my client, service, or a portal menu item?</summary>
          <p>Confirm that you selected the intended client. If the option is still missing, ask your organization’s MIHUB administrator to check your access or confirm that the service is available for that client.</p>
        </details>
        <details open>
          <summary>Why is Next or Submit unavailable?</summary>
          <p>Complete the fields marked as required and make sure your product and service selections are available. In the change wizard, add the business impact and a testable acceptance criterion before moving on.</p>
        </details>
        <details open>
          <summary>What if my request was created but the attachments failed?</summary>
          <p>Open the existing request from <strong>My Requests</strong> and use <strong>Add attachment</strong> to upload the files again.</p>
        </details>
      </section>
    </main>
  </div>

  <footer><div class="wrap"><a href="#top">Back to top</a></div></footer>
</body>
</html>
`,a=o.replace(/href="#([^"]+)"/g,'href="about:srcdoc#$1"');function l(){const{t:e}=t();return n.jsx(r,{component:"iframe",title:e("navigation.portalDocumentation"),srcDoc:a,sandbox:"allow-popups allow-popups-to-escape-sandbox",sx:{display:"block",width:"100%",height:"calc(100dvh - 120px)",minHeight:360,border:0}})}export{l as PortalDocumentationPage};
