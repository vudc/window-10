import { useEffect, useState } from 'react'

const FALLBACK_QUOTA = 50 * 1024 * 1024

export const useStorageQuota = () => {
    const [quota, setQuota] = useState(FALLBACK_QUOTA)
    useEffect(() => {
        let cancelled = false
        navigator.storage
            ?.estimate()
            .then((estimate) => !cancelled && estimate.quota && setQuota(estimate.quota))
            .catch(() => undefined)
        return () => {
            cancelled = true
        }
    }, [])
    return quota
}
