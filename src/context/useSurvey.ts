import { useContext } from 'react'
import { SurveyContext } from './context'

export function useSurvey() {
	const ctx = useContext(SurveyContext)
	if (!ctx) throw new Error('useSurvey debe usarse dentro de <SurveyProvider>')
	return ctx
}
