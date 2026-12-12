// The red silhouette of a unit hidden behind a building, as in an RTS.
// The renderer draws every unit twice more after the opaques (see the Units
// features on PC_Renderer and Mobile_Renderer):
//   pass 0 "Mark" marks the stencil where a unit is seen;
//   pass 1 "Occluded" paints the unit where something is in front of it,
//   except over a pixel that pass 0 marked. So a unit does not light up behind
//   itself, and a unit behind another unit does not paint over it.
Shader "Hexwex/UnitOccluded"
{
    Properties
    {
        _Color ("Color", Color) = (1, 0.12, 0.08, 0.75)
        _RimPower ("Rim Power", Range(0.5, 8)) = 2
    }

    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Transparent" "Queue" = "Transparent" }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

        CBUFFER_START(UnityPerMaterial)
            half4 _Color;
            half _RimPower;
        CBUFFER_END

        struct Attributes
        {
            float4 positionOS : POSITION;
            float3 normalOS : NORMAL;
        };

        struct Varyings
        {
            float4 positionCS : SV_POSITION;
            float3 normalWS : TEXCOORD0;
            float3 viewWS : TEXCOORD1;
        };

        Varyings Vert(Attributes input)
        {
            Varyings output;
            float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
            output.positionCS = TransformWorldToHClip(positionWS);
            output.normalWS = TransformObjectToWorldNormal(input.normalOS);
            output.viewWS = GetWorldSpaceViewDir(positionWS);
            return output;
        }
        ENDHLSL

        Pass
        {
            Name "Mark"
            ColorMask 0
            ZWrite Off
            ZTest LEqual
            Stencil
            {
                Ref 1
                Comp Always
                Pass Replace
            }

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag

            half4 Frag(Varyings input) : SV_Target
            {
                return 0;
            }
            ENDHLSL
        }

        Pass
        {
            Name "Occluded"
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            ZTest Greater
            Stencil
            {
                Ref 1
                Comp NotEqual
            }

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag

            half4 Frag(Varyings input) : SV_Target
            {
                // Brighter at the edges, so the shape reads through a wall.
                half facing = saturate(dot(normalize(input.normalWS), normalize(input.viewWS)));
                half rim = pow(1 - facing, _RimPower);
                return half4(_Color.rgb, saturate(_Color.a * (0.45 + 0.55 * rim)));
            }
            ENDHLSL
        }
    }
}
