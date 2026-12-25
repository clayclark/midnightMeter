import { ANSWERS, type AnswerKey } from '$lib/head-to-head'

export const match = (param: string): param is AnswerKey => (ANSWERS as readonly string[]).includes(param)
