<script lang="ts">
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let demoSignedIn = $state(false);
</script>

<main>
  <h1>ทรัพยากรตัวอย่าง</h1>
  <p>รายการมาจาก Web-owned mock; ไม่ได้เรียก Microservice API</p>

  {#if demoSignedIn}
    <button type="button" onclick={() => (demoSignedIn = false)}>
      ออกจากระบบตัวอย่าง
    </button>
    <p role="status">สถานะ UI: เข้าระบบตัวอย่างในหน้านี้แล้ว</p>
  {:else}
    <button type="button" onclick={() => (demoSignedIn = true)}>
      เข้าสู่ระบบตัวอย่าง
    </button>
    <p role="status">สถานะ UI: ยังไม่ได้เข้าสู่ระบบตัวอย่าง</p>
  {/if}

  <h2>รายการ</h2>
  {#if data.state === 'ready'}
    <ul>
      {#each data.resources as resource (resource.id)}
        <li>
          <strong>{resource.name}</strong>
          <span>{resource.code}</span>
          <span>{resource.price} สตางค์ </span>
          <span>{resource.isActive ? 'พร้อมใช้งาน' : 'ปิดใช้งาน'}</span>
        </li>
      {/each}
    </ul>
  {:else if data.state === 'empty'}
    <p>ไม่พบ resources ใน mock</p>
  {:else if data.state === 'http-error'}
    <p role="alert">{data.message}</p>
  {:else if data.state === 'network-error'}
    <p role="alert">{data.message}</p>
  {:else if data.state === 'invalid-data'}
    <p role="alert">{data.message}</p>
  {/if}

  <p>สถานะ demo login เปลี่ยน UI ในหน้านี้เท่านั้น ไม่ใช่การยืนยันตัวตนหรือ authorization</p>
</main>
