import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useNotice } from '../ui/notice'

const saidSchema = z.object({ said: z.string() })

export const useSaid = (): void => {
  const location = useLocation()
  const navigate = useNavigate()
  const said = saidSchema.safeParse(location.state).data?.said
  const told = useRef(false)
  const { show } = useNotice()
  useEffect(() => {
    if (said === undefined || told.current) return
    told.current = true
    show({ look: 'success', words: said })
    void navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null })
  }, [said, show, navigate, location.pathname, location.search, location.hash])
}

