import React, { useEffect } from 'react'
import { OfficialWinnerDecreeSection } from '../../components/public/OfficialWinnerDecreeSection'

export const OfficialFinalistsPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen bg-[#F5F8F4]">
      <OfficialWinnerDecreeSection showHeader={true} />
    </div>
  )
}
