import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { TwitterApi } from 'twitter-api-v2'
import { differenceInDays } from 'date-fns'
import { getDb } from '@/lib/db'
import type { Prediction } from '@/types'

async function generateTwitterPost(prediction: Prediction): Promise<string> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const daysPast = Math.abs(differenceInDays(new Date(prediction.deadline_date!), new Date()))
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 600,
    messages: [{
      role: 'user',
      content: `Write a viral tweet (<260 chars) calling out this expired AI prediction. Snarky but factual.
${prediction.claimant} (${prediction.claimant_title}) predicted: "${prediction.summary}"
Timeline claimed: "${prediction.deadline_raw}" — ${daysPast} days overdue.
Return tweet text only. No hashtags.`,
    }],
  })
  const firstBlock = response.content[0]
  const text = firstBlock.type === 'text' ? firstBlock.text.trim() : ''
  return `${text}\n\n${prediction.source_url}\n\n#AIDoomClock #AIHype`
}

async function generateLinkedInPost(prediction: Prediction): Promise<string> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  const daysPast = Math.abs(differenceInDays(new Date(prediction.deadline_date!), new Date()))
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 800,
    messages: [{
      role: 'user',
      content: `Write a LinkedIn post (150-250 words) about this expired AI prediction. Professional but pointed.
${prediction.claimant} (${prediction.claimant_title} at ${prediction.claimant_company}): "${prediction.quote}"
Timeline: "${prediction.deadline_raw}" — ${daysPast} days overdue.
Source: ${prediction.source_url}
Hook opening (not "I"). End with CTA to follow for more. Return post text only.`,
    }],
  })
  const firstBlock = response.content[0]
  return firstBlock.type === 'text' ? firstBlock.text.trim() : ''
}

export async function POST(request: NextRequest) {
  if (request.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sql = getDb()
  const today = new Date().toISOString().split('T')[0]

  // Get expired predictions that haven't been posted yet
  const expiredResult = await sql.query(`
    SELECT * FROM predictions
    WHERE status = 'pending'
      AND deadline_date <= $1
      AND posted_twitter = false
    LIMIT 3
  `, [today])
  const expired = (expiredResult as any).rows as Prediction[]

  const posted: string[] = []

  for (const prediction of expired) {
    try {
      const [twitterText, linkedinText] = await Promise.all([
        generateTwitterPost(prediction),
        generateLinkedInPost(prediction),
      ])

      let twitterPosted = false, linkedinPosted = false

      try {
        const client = new TwitterApi({
          appKey: process.env.TWITTER_API_KEY!, appSecret: process.env.TWITTER_API_SECRET!,
          accessToken: process.env.TWITTER_ACCESS_TOKEN!, accessSecret: process.env.TWITTER_ACCESS_SECRET!,
        })
        const tweet = await client.v2.tweet(twitterText.slice(0, 280))

        await sql.query(`
          INSERT INTO social_posts (prediction_id, platform, post_type, content, status, posted_at, platform_post_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [prediction.id, 'twitter', 'deadline_expired', twitterText, 'posted', new Date().toISOString(), tweet.data.id])

        twitterPosted = true
      } catch (e) { console.error('Twitter failed:', e) }

      await new Promise((r) => setTimeout(r, 2000))

      try {
        const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
            'Content-Type': 'application/json',
            'X-Restli-Protocol-Version': '2.0.0',
          },
          body: JSON.stringify({
            author: `urn:li:organization:${process.env.LINKEDIN_ORGANIZATION_ID}`,
            lifecycleState: 'PUBLISHED',
            specificContent: { 'com.linkedin.ugc.ShareContent': { shareCommentary: { text: linkedinText }, shareMediaCategory: 'NONE' } },
            visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
          }),
        })
        if (res.ok) {
          const data = await res.json()
          await sql.query(`
            INSERT INTO social_posts (prediction_id, platform, post_type, content, status, posted_at, platform_post_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [prediction.id, 'linkedin', 'deadline_expired', linkedinText, 'posted', new Date().toISOString(), data.id])

          linkedinPosted = true
        }
      } catch (e) { console.error('LinkedIn failed:', e) }

      // Update prediction status
      await sql.query(`
        UPDATE predictions
        SET status = 'expired',
            posted_twitter = $1,
            posted_linkedin = $2,
            posted_at = $3,
            times_shared = times_shared + 1,
            updated_at = $4
        WHERE id = $5
      `, [twitterPosted, linkedinPosted, new Date().toISOString(), new Date().toISOString(), prediction.id])

      posted.push(prediction.id)
      await new Promise((r) => setTimeout(r, 5000))
    } catch (e) { console.error(`Failed for ${prediction.id}:`, e) }
  }

  return NextResponse.json({ posted: posted.length, ids: posted })
}
