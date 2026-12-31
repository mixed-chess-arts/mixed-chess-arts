<script lang="ts">
	import qr from '#lib/assets/discord-qr.png';
	import { en } from '#lib/text/en.ts';
	import { discordUrl, sourceUrl } from './links.ts';
</script>

<footer>
	<div>
		<section aria-labelledby="discord">
			<h2 id="discord">{en.footer.title}</h2>
			<p>{en.footer.text}</p>
			<a class="action" href={discordUrl}>{en.footer.join}</a>
			<span class="links">
				<a class="source" href={sourceUrl}>{en.footer.source}</a>
				<a class="source" href="/licences">{en.licences.title}</a>
			</span>
		</section>
		<!-- For someone at a computer who wants Discord on their phone. -->
		<figure>
			<img src={qr} alt={en.footer.qrAlt} width="160" height="160" loading="lazy" />
			<figcaption>{en.footer.qrCaption}</figcaption>
		</figure>
	</div>
</footer>

<style>
	footer {
		background: #000;
		color: #fff;
	}

	div {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 40px 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 40px;
	}

	h2 {
		font-size: 32px;
	}

	p {
		margin: 12px 0 20px;
	}

	.links {
		display: flex;
		gap: 24px;
	}

	.source {
		display: flex;
		align-items: center;
		width: fit-content;
		min-height: 44px;
		margin-top: 16px;
		font-size: 15px;
	}

	figure {
		display: none;
		margin: 0;
		text-align: center;
		font-size: 15px;
	}

	img {
		display: block;
		margin-bottom: 8px;
	}

	@media (min-width: 860px) {
		div {
			padding: 56px 40px;
		}

		figure {
			display: block;
		}
	}
</style>
