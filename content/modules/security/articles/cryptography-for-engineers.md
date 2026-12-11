---
title: Cryptography for engineers
summary: Hashing versus encryption versus encoding, symmetric and asymmetric encryption, MACs, digital signatures and key exchange, how TLS combines them, and the mistakes that break real systems.
level: intermediate
minutes: 17
---
You do not need to invent cryptography to be a good engineer, and you should not. You do need to choose the right tool, use it correctly, and explain why. After this article you will be able to tell hashing, encryption and encoding apart, pick symmetric or asymmetric cryptography for a job, explain signatures and Diffie-Hellman key exchange, map them onto TLS, and spot the common mistakes in code review.

## Encoding, hashing and encryption are different things

A confusing number of interview answers mix these up. Start with what each one is for.

| | Encoding | Hashing | Encryption |
|--|----------|---------|------------|
| Purpose | Represent data in another format | Fixed-size fingerprint of data | Keep data secret |
| Uses a key | No | No (except keyed hashes like HMAC) | Yes |
| Reversible | Yes, by anyone | No (one-way) | Yes, with the right key |
| Examples | Base64, hex, URL encoding, UTF-8 | SHA-256, SHA-3, BLAKE2 | AES-GCM, ChaCha20-Poly1305, RSA-OAEP |
| Protects | Nothing; it is about compatibility | Integrity (detects changes) | Confidentiality (and integrity, if authenticated) |

> **Common mistake:** "The password is safe, it is Base64 encoded." Base64 is a format, like writing a number in hex. Anyone can decode `YWRtaW46c2VjcmV0` back to `admin:secret` in one line.

## Hash functions

A cryptographic hash function turns any input into a fixed-size output (256 bits for SHA-256) such that:

- the same input always gives the same output,
- a one-bit change in the input changes about half the output bits (the avalanche effect),
- you cannot find an input from its hash (**preimage resistance**), and
- you cannot find two inputs with the same hash (**collision resistance**).

```python
import hashlib

print(hashlib.sha256(b"hello").hexdigest())
```

```cpp
#include <openssl/evp.h>
#include <cstdio>
#include <string>

int main() {
    std::string msg = "hello";
    unsigned char digest[EVP_MAX_MD_SIZE];
    unsigned int len = 0;
    EVP_Digest(msg.data(), msg.size(), digest, &len, EVP_sha256(), nullptr);
    for (unsigned int i = 0; i < len; i++) std::printf("%02x", digest[i]);
    std::printf("\n");
}
```

```java
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

public class Sha {
    public static void main(String[] args) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest("hello".getBytes(StandardCharsets.UTF_8));
        System.out.println(HexFormat.of().formatHex(digest));
    }
}
```

```javascript
import { createHash } from "node:crypto";

console.log(createHash("sha256").update("hello").digest("hex"));
```

All four print `2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824`.

Hashes are used to check downloads, detect changed files, identify content (Git names objects by hash) and as building blocks inside signatures and TLS. **MD5 and SHA-1 are broken for collisions** (a practical SHA-1 collision was published in 2017), so do not use them for anything security-related. Use SHA-256, SHA-512, SHA-3 or BLAKE2/BLAKE3.

Plain hashes are **too fast for passwords**. Passwords need deliberately slow functions like Argon2id or bcrypt, covered in the authentication article.

### MACs: hashing with a key

A hash proves data has not changed only if the attacker cannot also replace the hash. A **message authentication code** (MAC) mixes in a secret key, so only someone with the key can produce a valid tag. **HMAC-SHA256** is the standard choice: webhook providers sign payloads with it, and the receiver recomputes and compares the tag. Do not invent your own construction like `sha256(key + message)`, which is vulnerable to length-extension attacks with SHA-256. Compare tags with a constant-time function (`hmac.compare_digest` in Python, `crypto.timingSafeEqual` in Node.js).

## Symmetric encryption

Symmetric encryption uses **one key** to encrypt and decrypt. It is fast, often hardware-accelerated, and used for almost all bulk data: disk encryption, database fields, the body of every TLS connection.

**AES** is the standard block cipher (128-bit blocks, 128 or 256-bit keys). A block cipher on its own encrypts 16 bytes; a **mode** says how to handle longer data, and the mode matters enormously:

- **ECB** encrypts each block independently, so identical plaintext blocks give identical ciphertext blocks and patterns show through. Never use it.
- **CBC** chains blocks with a random IV, but provides no integrity on its own and has been the source of many padding oracle attacks.
- **GCM** is an **AEAD** mode (authenticated encryption with associated data): it encrypts and produces an authentication tag, so any tampering is detected on decryption. This is what you want.

**ChaCha20-Poly1305** is the other widely used AEAD, fast on devices without AES hardware support.

```python
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

key = AESGCM.generate_key(bit_length=256)
aesgcm = AESGCM(key)
nonce = os.urandom(12)
ciphertext = aesgcm.encrypt(nonce, b"PAN ABCDE1234F", b"user-42")
print(aesgcm.decrypt(nonce, ciphertext, b"user-42"))
```

The third argument is associated data: authenticated but not encrypted, here tying the ciphertext to one user so it cannot be swapped into another user's row. The nonce is stored next to the ciphertext; it is not secret.

The rule that breaks GCM if ignored: **never reuse a nonce with the same key.** Reuse leaks the XOR of the two plaintexts and lets an attacker forge tags. Use random 96-bit nonces (and rotate keys well before billions of messages) or a counter you can guarantee never repeats.

The hard part of symmetric encryption is not the algorithm, it is the **key**: both sides need it, and anyone who gets it can read everything. That leads to asymmetric cryptography.

## Asymmetric (public key) cryptography

Each party has a **key pair**: a **public key** they can share with anyone and a **private key** they never share. What one key does, only the other can undo or verify.

- **Encryption:** anyone encrypts with your public key; only your private key decrypts.
- **Signatures:** you sign with your private key; anyone verifies with your public key.

Common algorithms: **RSA** (2048-bit keys minimum, 3072 for long-lived keys) and **elliptic curve** cryptography such as P-256, X25519 for key exchange and Ed25519 for signatures, which give equivalent security with much smaller keys and faster operations.

Asymmetric operations are slow and can only handle small inputs, so real systems use **hybrid encryption**: asymmetric cryptography agrees on or protects a random symmetric key, and the symmetric key encrypts the data. TLS, PGP and envelope encryption in cloud key management services all work this way.

## Digital signatures

A signature proves that a message came from the holder of a private key and has not changed since it was signed.

```seq
title: Signing and verifying a software release
actors: Publisher, Download mirror, User
Publisher -> Publisher: hash the release file, sign the hash with the private key
Publisher -> Download mirror: release file + signature
Download mirror --> User: release file + signature
User -> User: hash the file, verify the signature with the publisher's public key
note: If one byte of the file changed, or the signature came from a different key, verification fails. The mirror does not need to be trusted.
```

Signatures give **integrity**, **authenticity** and **non-repudiation** (only the private key holder could have signed). You meet them everywhere: TLS certificates (a CA signs the server's public key), JWTs signed with RS256 or EdDSA, signed mobile apps and OS updates, signed Git commits and digitally signed PDF documents.

The catch: you need to trust that the public key really belongs to the publisher. Certificates and certificate authorities exist to solve exactly that.

## Key exchange: Diffie-Hellman

How do two parties who have never met agree on a secret key over a network everyone can watch? **Diffie-Hellman** (DH) does it without ever sending the secret.

The usual intuition uses paint. Alice and Bob publicly agree on a common colour. Each mixes in a secret colour of their own and sends the mixture. Each then adds their own secret colour to the mixture they received. Both end up with the same final colour, while an eavesdropper who saw only the common colour and the two mixtures cannot un-mix them.

```seq
title: Elliptic curve Diffie-Hellman (X25519)
actors: Client, Eavesdropper, Server
Client -> Client: random private a, public A = a x G
Server -> Server: random private b, public B = b x G
Client -> Server: A
Eavesdropper -> Eavesdropper: sees A and B, cannot compute the secret
Server --> Client: B
Client -> Client: secret = a x B
Server -> Server: secret = b x A, which is the same point
note: Both derive symmetric keys from the shared secret. It was never sent over the network.
```

Two essential points:

- **Plain DH does not authenticate anyone.** An active attacker in the middle could run one exchange with each side. TLS prevents this by having the server **sign** the handshake with its certificate's private key.
- **Ephemeral DH gives forward secrecy.** Using fresh key pairs for each connection (ECDHE) means a stolen long-term key cannot decrypt recorded past traffic.

## How TLS puts it together

| Step in TLS 1.3 | Primitive | Why |
|-----------------|-----------|-----|
| Agree on a shared secret | Ephemeral ECDH (X25519), increasingly hybrid with post-quantum ML-KEM | Secret key without sending it, with forward secrecy |
| Prove the server's identity | Certificate chain signed by CAs, plus a signature over the handshake | Stops man-in-the-middle |
| Derive session keys | HKDF, built on HMAC-SHA256 or SHA-384 | Turn the shared secret into encryption keys |
| Protect application data | AES-GCM or ChaCha20-Poly1305 | Fast, authenticated bulk encryption |
| Detect handshake tampering | Finished messages, a MAC over the transcript | Both sides saw the same handshake |

This is the answer to "why does TLS need both asymmetric and symmetric crypto?": asymmetric for agreeing on keys and proving identity, symmetric for speed.

**Post-quantum note (as of 2026):** a large enough quantum computer would break RSA and elliptic curve cryptography. NIST published standards for post-quantum algorithms in 2024 (ML-KEM for key exchange, ML-DSA and SLH-DSA for signatures), and major browsers and CDNs already use a hybrid of X25519 and ML-KEM for TLS key exchange by default, to protect traffic recorded today from decryption later.

## Randomness

Keys, nonces, session IDs, reset tokens and OTPs must come from a **cryptographically secure random number generator** (CSPRNG). General-purpose generators like Python's `random`, Java's `java.util.Random` or JavaScript's `Math.random()` are predictable from their outputs.

| Language | Use | Do not use for secrets |
|----------|-----|------------------------|
| Python | `secrets.token_urlsafe()`, `os.urandom()` | `random` |
| Java | `java.security.SecureRandom` | `java.util.Random` |
| JavaScript | `crypto.getRandomValues()`, `crypto.randomBytes()` in Node.js | `Math.random()` |
| C++ | The OS (`getrandom`) or a library such as libsodium's `randombytes_buf` | `rand()`, `std::mt19937` |

## Key management

Strong algorithms with leaked keys protect nothing. Practical rules:

- Never hard-code keys or commit them to Git. Store them in a secrets manager or a **key management service** (KMS) such as AWS KMS, Google Cloud KMS or Azure Key Vault, or a hardware security module (HSM).
- Use **envelope encryption**: data is encrypted with a data key, and the data key is encrypted by a master key that never leaves the KMS.
- **Rotate** keys on a schedule and immediately after suspected exposure; design so that rotation does not require downtime (key IDs alongside ciphertext help).
- Give each purpose its own key, and give services access only to the keys they need.

## Common mistakes

1. **Rolling your own crypto.** Custom algorithms, protocols or "clever" combinations. Use well-reviewed, high-level libraries (libsodium, Python's `cryptography`, Tink, the platform's TLS).
2. **Encryption without authentication** (AES-CBC or CTR with no MAC). Use an AEAD mode.
3. **Reusing nonces** with AES-GCM or ChaCha20-Poly1305.
4. **ECB mode**, often chosen by accident as a library default.
5. **Fast or unsalted hashes for passwords.**
6. **Treating encoding or hashing as encryption.**
7. **Predictable randomness** for tokens and keys.
8. **Comparing MACs or tokens with `==`**, leaking timing information.
9. **Disabling certificate verification** (`verify=False`, "trust all certificates") to make an error go away, which silently allows man-in-the-middle attacks.
10. **Outdated algorithms**: MD5, SHA-1, DES, 3DES, RC4, RSA keys below 2048 bits, TLS below 1.2.
11. **Keys in source code, logs or container images.**

## Interview questions

**Q:** What is the difference between hashing, encryption and encoding?

Encoding changes the representation of data for compatibility and anyone can reverse it, like Base64. Hashing produces a fixed-size, one-way fingerprint used to detect changes. Encryption uses a key to keep data confidential, and only someone with the right key can reverse it.

**Q:** When would you use symmetric versus asymmetric encryption?

Symmetric encryption is fast and used for bulk data, but both sides need the same key. Asymmetric cryptography solves key distribution and enables signatures but is slow and limited in size. Real systems combine them: asymmetric to agree on or wrap a key, symmetric to encrypt the data.

**Q:** Why is AES-GCM preferred over AES-CBC?

GCM is authenticated encryption: it detects any modification of the ciphertext, while CBC alone only provides confidentiality and has led to padding oracle attacks. GCM requires a unique nonce for every message under the same key.

**Q:** How does a digital signature work and what does it guarantee?

The signer hashes the message and signs the hash with their private key; anyone verifies with the matching public key. A valid signature proves the message has not changed and came from the private key holder, giving integrity, authenticity and non-repudiation.

**Q:** Explain Diffie-Hellman key exchange and its weakness.

Each side generates a private value and sends a public value derived from it; combining their own private value with the other's public value gives both the same secret, which an eavesdropper cannot compute. On its own it does not authenticate the parties, so an active man in the middle can intercept it. TLS fixes this by signing the exchange with the server's certificate key.

**Q:** What is HMAC used for?

It produces a tag from a message and a shared secret key, proving the message was not changed and came from someone with the key. Webhook signatures and JWTs signed with HS256 use HMAC. Tags must be compared in constant time.

**Q:** Why should you not use Math.random() to generate a password reset token?

It is not cryptographically secure, so its output can be predicted from previous values. Tokens must come from a CSPRNG, such as crypto.getRandomValues or crypto.randomBytes in JavaScript.

**Q:** How does TLS use both asymmetric and symmetric cryptography?

It uses ephemeral elliptic curve Diffie-Hellman to agree on a shared secret and certificate signatures to authenticate the server, then derives symmetric keys and protects all application data with fast authenticated ciphers like AES-GCM.

## Further reading

- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [Python cryptography library documentation](https://cryptography.io/en/latest/)
- [libsodium documentation](https://doc.libsodium.org/)
- [Crypto 101 (free book)](https://www.crypto101.io/)
- [Public-key cryptography on Wikipedia](https://en.wikipedia.org/wiki/Public-key_cryptography)
