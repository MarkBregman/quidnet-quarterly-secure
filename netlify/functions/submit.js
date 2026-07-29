/**
 * Netlify Function: submit
 * Proxies portfolio company questionnaire submissions to Airtable.
 * The Airtable token lives ONLY in this server-side function via
 * Netlify environment variables — never exposed to the browser.
 */

exports.handler = async function(event, context) {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  // Read token from Netlify environment variable (set in Netlify dashboard)
  const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN;
  const AIRTABLE_BASE  = process.env.AIRTABLE_BASE  || 'app6MVMEqBnGqizRu';
  const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || 'Quarterly Updates';

  if (!AIRTABLE_TOKEN) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server configuration error: Airtable token not set.' })
    };
  }

  let fields;
  try {
    fields = JSON.parse(event.body);
  } catch(e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body.' }) };
  }

  // Remove null/empty fields
  Object.keys(fields).forEach(k => {
    if (fields[k] === null || fields[k] === '' || fields[k] === undefined) {
      delete fields[k];
    }
  });

  try {
    const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${encodeURIComponent(AIRTABLE_TABLE)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AIRTABLE_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ fields })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Airtable error:', data);
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: data.error?.message || 'Airtable submission failed.' })
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, id: data.id })
    };

  } catch(e) {
    console.error('Function error:', e);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Submission failed. Please try again.' })
    };
  }
};
