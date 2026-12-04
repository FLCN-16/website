import React from "react"

import type { PayloadRequest } from "payload"

import "./widgets.css"

import { InquiryBreakdownChart } from "./InquiryBreakdownChart"
import { groupByInquiry, type SubmissionField } from "./widget-data"

type Props = { req: PayloadRequest }

export default async function InquiryBreakdown({ req }: Props) {
  const { payload } = req

  const { docs } = await payload.find({
    collection: "form-submissions",
    limit: 500,
    depth: 0,
  })

  const data = groupByInquiry(docs as Array<{ submissionData?: SubmissionField[] | null }>)

  return (
    <div className="flcn-widget">
      <div className="flcn-widget__header">
        <h3 className="flcn-widget__title">Inquiry Breakdown</h3>
      </div>
      {data.length === 0 ? <p className="flcn-widget__empty">No inquiries yet.</p> : <InquiryBreakdownChart data={data} />}
    </div>
  )
}
