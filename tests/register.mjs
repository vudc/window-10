import { registerHooks } from 'node:module'

registerHooks({
    resolve(specifier, context, nextResolve) {
        const needsExtension = specifier.startsWith('.') && !/\.\w+$/.test(specifier)
        return nextResolve(needsExtension ? `${specifier}.ts` : specifier, context)
    }
})
