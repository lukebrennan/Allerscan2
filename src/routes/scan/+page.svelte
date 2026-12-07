<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import BarcodeForm from '#lib/components/BarcodeForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { createDetector } from '#lib/detector.ts';
	import { isBarcode } from '#lib/product.ts';

	type Status = 'starting' | 'scanning' | 'found' | 'denied' | 'unavailable';

	let video = $state<HTMLVideoElement>();
	let status = $state<Status>('starting');
	let track: MediaStreamTrack | undefined;
	let torchAvailable = $state(false);
	let torchOn = $state(false);

	const messages: Record<Status, string> = {
		starting: 'Starting the camera…',
		scanning: 'Hold the barcode inside the frame.',
		found: 'Barcode found. Loading the product…',
		denied:
			'Camera access was blocked. Allow the camera for this site in your browser settings, or type the barcode below.',
		unavailable: 'No camera is available on this device. Type the barcode below instead.'
	};

	async function toggleTorch() {
		torchOn = !torchOn;
		try {
			await track?.applyConstraints({ advanced: [{ torch: torchOn } as MediaTrackConstraintSet] });
		} catch {
			torchOn = false;
		}
	}

	onMount(() => {
		let stream: MediaStream | undefined;
		let timer: ReturnType<typeof setTimeout>;
		let stopped = false;

		async function start() {
			if (!navigator.mediaDevices?.getUserMedia || !video) {
				status = 'unavailable';
				return;
			}
			try {
				stream = await navigator.mediaDevices.getUserMedia({
					audio: false,
					video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }
				});
			} catch (e) {
				status = (e as DOMException).name === 'NotAllowedError' ? 'denied' : 'unavailable';
				return;
			}
			if (stopped) {
				stream.getTracks().forEach((t) => t.stop());
				return;
			}

			video.srcObject = stream;
			await video.play();
			track = stream.getVideoTracks()[0];
			const capabilities = track.getCapabilities?.() as { torch?: boolean } | undefined;
			torchAvailable = Boolean(capabilities?.torch);

			const detector = await createDetector();
			status = 'scanning';

			const tick = async () => {
				if (stopped || !video) return;
				try {
					const codes = await detector.detect(video);
					const hit = codes.map((code) => code.rawValue).find(isBarcode);
					if (hit) {
						status = 'found';
						navigator.vibrate?.(80);
						await goto(`/product/${hit}`);
						return;
					}
				} catch {
					// A frame that fails to decode is normal while the camera focuses.
				}
				timer = setTimeout(tick, 150);
			};
			tick();
		}

		start().catch(() => (status = 'unavailable'));

		return () => {
			stopped = true;
			clearTimeout(timer);
			stream?.getTracks().forEach((t) => t.stop());
		};
	});
</script>

<Seo
	title="Scan a Food Barcode for Allergens | AllerScan"
	description="Use your phone camera to scan a food barcode and check the product for allergens. Works in the browser with nothing to install."
/>

<h1>Scan a barcode</h1>

<div class="viewfinder" class:off={status === 'denied' || status === 'unavailable'}>
	<!-- svelte-ignore a11y_media_has_caption -->
	<video bind:this={video} playsinline muted></video>
	<div class="frame" aria-hidden="true"></div>
	{#if torchAvailable}
		<button class="torch" type="button" aria-pressed={torchOn} onclick={toggleTorch}>
			<Icon name="torch" />
			<span class="visually-hidden">Torch</span>
		</button>
	{/if}
</div>

<p class="status" role="status" data-status={status}>{messages[status]}</p>

<BarcodeForm />

<p class="muted small">No barcode? <a href="/label">Check a photo of the ingredients label</a>.</p>

<style>
	.viewfinder {
		position: relative;
		aspect-ratio: 4 / 3;
		max-height: 60vh;
		width: 100%;
		overflow: hidden;
		border-radius: var(--radius);
		background: #000;
	}
	.viewfinder.off {
		display: none;
	}
	video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.frame {
		position: absolute;
		inset: 28% 10%;
		border: 3px solid #fff;
		border-radius: 12px;
		box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.35);
	}
	.torch {
		position: absolute;
		right: 0.7rem;
		bottom: 0.7rem;
		width: 3rem;
		height: 3rem;
		border: 0;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.6);
		color: #fff;
		cursor: pointer;
	}
	.torch[aria-pressed='true'] {
		background: #fff;
		color: #000;
	}
	.status {
		margin: 0.9rem 0 1.4rem;
		font-weight: 600;
	}
</style>
