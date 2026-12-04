import React from "react"

import type { PayloadRequest } from "payload"

import "./widgets.css"

import { PostsActivityChart } from "./PostsActivityChart"
import { buildActivityData } from "./widget-data"

type Props = { req: PayloadRequest }

export default async function PostsActivity({ req }: Props) {
  const { payload } = req

  const twelveMonthsAgo = new Date()
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11)
  twelveMonthsAgo.setUTCDate(1)
  twelveMonthsAgo.setUTCHours(0, 0, 0, 0)

  const { docs } = await payload.find({
    collection: "posts",
    where: {
      and: [{ status: { equals: "published" } }, { publishedAt: { greater_than_equal: twelveMonthsAgo.toISOString() } }],
    },
    limit: 1000,
    depth: 0,
    select: { publishedAt: true },
  })

  const data = buildActivityData(docs as Array<{ publishedAt?: string | null }>, new Date())

  return (
    <div className="flcn-widget">
      <div className="flcn-widget__header">
        <h3 className="flcn-widget__title">Publishing Activity</h3>
        <span className="flcn-widget__action">Last 12 months</span>
      </div>
      <PostsActivityChart data={data} />
    </div>
  )
}
