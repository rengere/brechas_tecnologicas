export default function Logo({ small = false }: { small?: boolean }) {
	return <img className={`logo ${small ? 'logo--sm' : ''}`} src="/images/logoGeresa.jpg" alt="Logo de Geresa" />
}
